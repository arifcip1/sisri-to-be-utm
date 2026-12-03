import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";
import { calcWorkingDays, calcCalendarDays } from "@/lib/working-days";

/**
 * POST /api/v1/siakad/khs/{project_id}/sign-publish
 * 24. Pengesahan digital KHS oleh Kajur & publikasi real-time ke KHS SIAKAD
 * (Rekam khs_published_at Akhir K9 & K10 — End Event COMPLETED_GRADED)
 *
 * Rules:
 * - Dosen berwenang / Kajur menginput pengesahan (PIN / passphrase konfirmasi).
 * - Prasyarat:
 *   1. Nilai akhir sudah dikalkulasi & ditetapkan (grade_established_at != null).
 *   2. Jika sidang berstatus revisi, revisi sidang sudah APPROVED_COMPLETE.
 * - Eksekusi Transaksi ACID:
 *   1. Set siakad_student_records.kajur_signed_by = user.id
 *   2. Set siakad_student_records.khs_published_at = NOW() (Akhir K9 & K10)
 *   3. Set thesis_projects.project_status = 'COMPLETED_GRADED' (End Event BPMN)
 * - Menghitung:
 *   - Durasi KPI K9 (Hari Kerja): grade_established_at -> khs_published_at
 *   - Durasi KPI K10 (Hari Kalender): first_topic_submitted_at -> khs_published_at
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ project_id: string }> }
) {
  try {
    const { project_id: projectId } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "KAJUR" && user.role !== "ADMIN_PRODI" && user.role !== "DOSEN") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya Ketua Jurusan (Kajur) atau Admin yang berwenang mengesahkan dan mempublikasikan KHS.",
        status: 403,
      });
    }

    const body = await req.json().catch(() => ({}));
    const { passphrase, notes } = body;

    const project = await prisma.thesisProject.findUnique({
      where: { id: projectId },
      include: {
        student: true,
        academicEvents: {
          where: { eventType: "SIDANG" },
          orderBy: { attemptNumber: "desc" },
          include: {
            examiners: {
              where: { attendanceStatus: { not: "ABSENT_REPLACED" } },
              include: { lecturer: { select: { id: true, fullName: true } } },
            },
            assessmentScores: true,
            revisionCycles: {
              where: { revisionStage: "SIDANG" },
              orderBy: { cycleNumber: "desc" },
            },
          },
        },
      },
    });

    if (!project) {
      return apiError({
        errorCode: "PROJECT_NOT_FOUND",
        message: "Data skripsi mahasiswa tidak ditemukan.",
        status: 404,
      });
    }

    // Cek record SIAKAD
    const siakadRecord = await prisma.siakadStudentRecord.findUnique({
      where: { studentId: project.studentId },
    });

    // Cek kelengkapan nilai dari SELURUH dosen penguji aktif (minimal kedua penguji harus sudah input nilai)
    const latestDefenseEvent = project.academicEvents[0];
    if (latestDefenseEvent && latestDefenseEvent.examiners.length > 0) {
      const scoredIds = new Set(latestDefenseEvent.assessmentScores.map((s) => s.evaluatorId));
      const missingExaminers = latestDefenseEvent.examiners.filter(
        (ex) => !scoredIds.has(ex.lecturerId)
      );
      if (missingExaminers.length > 0) {
        const missingNames = missingExaminers.map((m) => m.lecturer.fullName).join(", ");
        return apiError({
          errorCode: "INCOMPLETE_EXAMINER_SCORES",
          message: `Pengesahan KHS ditahan: Dosen penguji berikut belum menginput nilai sidang — ${missingNames}. Seluruh penguji wajib memberi nilai terlebih dahulu.`,
          status: 422,
        });
      }
    }

    if (!siakadRecord || !siakadRecord.gradeEstablishedAt || !siakadRecord.finalLetterGrade) {
      return apiError({
        errorCode: "GRADE_NOT_ESTABLISHED",
        message: "Nilai sidang belum ditetapkan secara lengkap oleh seluruh dewan penguji.",
        status: 422,
      });
    }

    // Cek kelayakan revisi sidang jika ada
    if (latestDefenseEvent && latestDefenseEvent.eventResult === "LULUS_BERSYARAT_REVISI") {
      const latestCycle = latestDefenseEvent.revisionCycles[0];
      if (!latestCycle || latestCycle.cycleDecisionStatus !== "APPROVED_COMPLETE") {
        return apiError({
          errorCode: "DEFENSE_REVISION_NOT_APPROVED",
          message: "Revisi naskah pascasidang belum disetujui lengkap (APPROVED_COMPLETE) oleh seluruh penguji.",
          status: 422,
        });
      }
    }

    const now = new Date();

    // Hitung KPI K9 dalam Hari Kerja (grade_established_at -> khs_published_at)
    const k9WorkingDays = await calcWorkingDays(siakadRecord.gradeEstablishedAt, now);

    // Hitung KPI K10 dalam Hari Kalender (first_topic_submitted_at -> khs_published_at)
    const k10CalendarDays = calcCalendarDays(project.firstTopicSubmittedAt, now);

    const result = await prisma.$transaction(async (tx) => {
      // 1. Publikasikan ke SIAKAD
      const updatedSiakad = await tx.siakadStudentRecord.update({
        where: { studentId: project.studentId },
        data: {
          kajurSignedBy: user.id,
          khsPublishedAt: now,
        },
      });

      // 2. Transisikan status skripsi ke COMPLETED_GRADED
      const updatedProject = await tx.thesisProject.update({
        where: { id: project.id },
        data: {
          projectStatus: "COMPLETED_GRADED",
        },
      });

      return {
        updatedSiakad,
        updatedProject,
      };
    });

    return apiSuccess("Pengesahan digital KHS berhasil. Nilai resmi telah dipublikasikan ke SIAKAD secara real-time.", {
      data: {
        project_id: project.id,
        student_id: project.studentId,
        student_name: project.student.fullName,
        student_nim: project.student.identityNumber,
        final_numeric_score: siakadRecord.finalNumericScore,
        final_letter_grade: siakadRecord.finalLetterGrade,
        project_status: result.updatedProject.projectStatus,
        kajur_signed_by: user.fullName || (user as any).name,
        khs_published_at: now,
        kpi_metrics: {
          k9_grade_publication_duration_working_days: k9WorkingDays,
          k9_grade_established_at: siakadRecord.gradeEstablishedAt,
          k9_khs_published_at: now,
          k10_total_completion_calendar_days: k10CalendarDays,
          k10_first_topic_submitted_at: project.firstTopicSubmittedAt,
          k10_khs_published_at: now,
        },
      },
    });
  } catch (err: any) {
    console.error("Error in POST /siakad/khs/[project_id]/sign-publish:", err);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: err.message || "Gagal mengesahkan dan mempublikasikan nilai KHS ke SIAKAD.",
      status: 500,
    });
  }
}
