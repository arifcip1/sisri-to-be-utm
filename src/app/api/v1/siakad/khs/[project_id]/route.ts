import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";
import { calcWorkingDays, calcCalendarDays } from "@/lib/working-days";

/**
 * GET /api/v1/siakad/khs/{project_id}
 * Mengambil detail KHS, nilai resmi yang terpublikasi, serta rincian tanda tangan digital Kajur.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ project_id: string }> }
) {
  try {
    const { project_id: projectId } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    const project = await prisma.thesisProject.findUnique({
      where: { id: projectId },
      include: {
        student: { select: { id: true, fullName: true, identityNumber: true, email: true } },
        supervisor1: { select: { id: true, fullName: true, identityNumber: true } },
        supervisor2: { select: { id: true, fullName: true, identityNumber: true } },
        researchField: true,
        academicEvents: {
          where: { eventType: "SIDANG" },
          orderBy: { attemptNumber: "desc" },
          take: 1,
          include: {
            examiners: {
              where: { attendanceStatus: { not: "ABSENT_REPLACED" } },
              include: { lecturer: { select: { id: true, fullName: true } } },
            },
            assessmentScores: true,
            revisionCycles: {
              where: { revisionStage: "SIDANG" },
              orderBy: { cycleNumber: "desc" },
              take: 1,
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

    const siakadRecord = await prisma.siakadStudentRecord.findUnique({
      where: { studentId: project.studentId },
      include: {
        academicAdvisor: { select: { id: true, fullName: true } },
        kajurUser: { select: { id: true, fullName: true, identityNumber: true } },
      },
    });

    if (!siakadRecord) {
      return apiError({
        errorCode: "SIAKAD_RECORD_NOT_FOUND",
        message: "Rekam akademik SIAKAD tidak ditemukan.",
        status: 404,
      });
    }

    let k9WorkingDays: number | null = null;
    let k10CalendarDays: number | null = null;

    if (siakadRecord.gradeEstablishedAt && siakadRecord.khsPublishedAt) {
      k9WorkingDays = await calcWorkingDays(
        siakadRecord.gradeEstablishedAt,
        siakadRecord.khsPublishedAt
      );
    }

    if (siakadRecord.khsPublishedAt) {
      k10CalendarDays = calcCalendarDays(
        project.firstTopicSubmittedAt,
        siakadRecord.khsPublishedAt
      );
    }

    const latestDefense = project.academicEvents[0];
    const activeExaminers = latestDefense?.examiners || [];
    const scores = latestDefense?.assessmentScores || [];
    const examinersProgress = activeExaminers.map((ex) => {
      const sc = scores.find((s) => s.evaluatorId === ex.lecturerId);
      return {
        lecturer_id: ex.lecturerId,
        full_name: ex.lecturer.fullName,
        examiner_role: ex.examinerRole,
        has_scored: !!sc,
        weighted_score: sc?.weightedTotalScore ?? null,
      };
    });
    const scoredExaminersCount = examinersProgress.filter((e) => e.has_scored).length;
    const allExaminersScored =
      activeExaminers.length > 0
        ? scoredExaminersCount >= activeExaminers.length
        : !!siakadRecord.gradeEstablishedAt;

    const latestDefenseCycle = latestDefense?.revisionCycles[0] || null;
    const needsDefenseRevision = latestDefense?.eventResult === "LULUS_BERSYARAT_REVISI";
    const isDefenseRevisionComplete = !needsDefenseRevision || latestDefenseCycle?.cycleDecisionStatus === "APPROVED_COMPLETE";

    return apiSuccess("Data KHS skripsi berhasil dimuat.", {
      data: {
        project_id: project.id,
        current_title: project.currentTitle,
        project_status: project.projectStatus,
        entry_path: project.entryPath,
        research_field: project.researchField.name,
        student: project.student,
        supervisor1: project.supervisor1,
        supervisor2: project.supervisor2,
        assessment_progress: {
          required_examiners_count: activeExaminers.length,
          scored_examiners_count: scoredExaminersCount,
          all_examiners_scored: allExaminersScored,
          examiners: examinersProgress,
        },
        defense_revision: {
          required: needsDefenseRevision,
          is_complete: isDefenseRevisionComplete,
          latest_status: latestDefenseCycle?.cycleDecisionStatus || null,
        },
        siakad: {
          total_sks_completed: siakadRecord.totalSksCompleted,
          is_thesis_krs_taken: siakadRecord.isThesisKrsTaken,
          active_semester_code: siakadRecord.activeSemesterCode,
          academic_advisor: siakadRecord.academicAdvisor,
          final_numeric_score: siakadRecord.finalNumericScore,
          final_letter_grade: siakadRecord.finalLetterGrade,
          grade_established_at: siakadRecord.gradeEstablishedAt,
          khs_published_at: siakadRecord.khsPublishedAt,
          is_published: !!siakadRecord.khsPublishedAt,
          kajur_signed_by: siakadRecord.kajurUser,
        },
        kpi: {
          k9_working_days: k9WorkingDays,
          k10_calendar_days: k10CalendarDays,
          first_topic_submitted_at: project.firstTopicSubmittedAt,
        },
      },
    });
  } catch (err: any) {
    console.error("Error in GET /siakad/khs/[project_id]:", err);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: err.message || "Gagal memuat data KHS skripsi.",
      status: 500,
    });
  }
}
