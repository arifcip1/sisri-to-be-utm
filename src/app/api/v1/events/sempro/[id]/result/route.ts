import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";
import { calcWorkingDays } from "@/lib/working-days";

/**
 * POST /api/v1/events/sempro/{id}/result
 * 13. Tetapkan hasil keputusan Sempro & rekam actual_executed_at (Akhir K4)
 *
 * State Machine Transitions:
 * - LULUS_TANPA_REVISI -> RESEARCH_IN_PROGRESS
 *   (Set research_started_at = NOW(), min_defense_eligible_date = +2 bulan, max_research_deadline_at = +2 semester)
 * - LULUS_BERSYARAT_REVISI -> SEMPRO_REVISION
 * - TIDAK_LULUS -> GUIDANCE_PROPOSAL (ulang bimbingan/sempro)
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "DOSEN" && user.role !== "KAPRODI" && user.role !== "ADMIN_PRODI") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya Dewan Penguji, Kaprodi, atau Admin yang dapat menetapkan hasil Sempro.",
        status: 403,
      });
    }

    const body = await req.json();
    const { result, notes } = body;

    const validResults = ["LULUS_TANPA_REVISI", "LULUS_BERSYARAT_REVISI", "TIDAK_LULUS"];
    if (!result || !validResults.includes(result)) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: `Hasil Sempro harus salah satu dari: ${validResults.join(", ")}.`,
        status: 400,
      });
    }

    const event = await prisma.academicEvent.findUnique({
      where: { id: eventId },
      include: {
        thesisProject: true,
        examiners: {
          where: { attendanceStatus: { not: "ABSENT_REPLACED" } },
        },
      },
    });

    if (!event || event.eventType !== "SEMPRO") {
      return apiError({
        errorCode: "EVENT_NOT_FOUND",
        message: "Data Seminar Proposal tidak ditemukan.",
        status: 404,
      });
    }

    if (user.role === "DOSEN") {
      const isAssignedExaminer = event.examiners.some((ex) => ex.lecturerId === user.userId);
      if (!isAssignedExaminer) {
        return apiError({
          errorCode: "NOT_AN_EXAMINER",
          message: "Hanya Dosen Penguji yang ditugaskan pada jadwal ini (atau Kaprodi) yang dapat menetapkan hasil Sempro.",
          status: 403,
        });
      }
    }

    const now = new Date();

    // Hitung durasi K4 dalam hari kerja jika readyToScheduleAt tersedia
    let k4WorkingDays = 0;
    if (event.readyToScheduleAt) {
      k4WorkingDays = await calcWorkingDays(event.readyToScheduleAt, now);
    }

    // Hitung tanggal-tanggal state machine baru
    let nextStatus = "RESEARCH_IN_PROGRESS";
    let researchStartedAt: Date | null = null;
    let minDefenseEligibleDate: Date | null = null;
    let maxResearchDeadlineAt: Date | null = null;

    if (result === "LULUS_TANPA_REVISI") {
      nextStatus = "RESEARCH_IN_PROGRESS";
      researchStartedAt = now;
      minDefenseEligibleDate = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000); // Jeda 2 bulan (60 hari)
      maxResearchDeadlineAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // Batas 2 semester (12 bulan)
    } else if (result === "LULUS_BERSYARAT_REVISI") {
      nextStatus = "SEMPRO_REVISION";
    } else {
      nextStatus = "GUIDANCE_PROPOSAL";
    }

    // Jalankan pembaruan dalam transaksi
    await prisma.$transaction(async (tx) => {
      // 1. Update event record
      await tx.academicEvent.update({
        where: { id: eventId },
        data: {
          eventResult: result,
          actualExecutedAt: now, // Titik akhir K4
          minutesOfEventNotes: notes || event.minutesOfEventNotes,
        },
      });

      // 2. Update thesis project status
      await tx.thesisProject.update({
        where: { id: event.thesisProjectId },
        data: {
          projectStatus: nextStatus,
          ...(researchStartedAt ? { researchStartedAt } : {}),
          ...(minDefenseEligibleDate ? { minDefenseEligibleDate } : {}),
          ...(maxResearchDeadlineAt ? { maxResearchDeadlineAt } : {}),
        },
      });
    });

    return apiSuccess(`Keputusan Sempro '${result}' berhasil disimpan. Status skripsi: ${nextStatus}.`, {
      data: {
        academic_event_id: eventId,
        event_result: result,
        next_project_status: nextStatus,
        k4_actual_executed_at: now,
        k4_duration_working_days: k4WorkingDays,
        cooldown_min_defense_date: minDefenseEligibleDate,
        max_research_deadline_at: maxResearchDeadlineAt,
      },
    });
  } catch (error: any) {
    console.error("Error POST /api/v1/events/sempro/[id]/result:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat menyimpan hasil Seminar Proposal.",
      status: 500,
    });
  }
}

