import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";
import { calcWorkingDays } from "@/lib/working-days";

/**
 * POST /api/v1/events/defense/{id}/result
 * 20. Tetapkan hasil keputusan Sidang (P6 | K7)
 *
 * State Machine Transitions:
 * - LULUS_BERSYARAT_REVISI -> DEFENSE_REVISION (Masuk ke siklus revisi satu pintu P7)
 * - LULUS_TANPA_REVISI -> Membuka penginputan komponen nilai sidang P8
 * - TIDAK_LULUS -> RESEARCH_IN_PROGRESS (Sidang ulang)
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
        message: "Hanya Dewan Penguji, Kaprodi, atau Admin yang dapat menetapkan hasil Sidang.",
        status: 403,
      });
    }

    const body = await req.json();
    const { result, notes } = body;

    const validResults = ["LULUS_TANPA_REVISI", "LULUS_BERSYARAT_REVISI", "TIDAK_LULUS"];
    if (!result || !validResults.includes(result)) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: `Hasil Sidang harus salah satu dari: ${validResults.join(", ")}.`,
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

    if (!event || event.eventType !== "SIDANG") {
      return apiError({
        errorCode: "EVENT_NOT_FOUND",
        message: "Data Sidang Skripsi tidak ditemukan.",
        status: 404,
      });
    }

    if (user.role === "DOSEN") {
      const isAssignedExaminer = event.examiners.some((ex) => ex.lecturerId === user.userId);
      if (!isAssignedExaminer) {
        return apiError({
          errorCode: "NOT_AN_EXAMINER",
          message: "Hanya Dosen Penguji yang ditugaskan pada jadwal ini (atau Kaprodi) yang dapat menetapkan hasil Sidang.",
          status: 403,
        });
      }
    }

    const now = new Date();

    let k7WorkingDays = 0;
    if (event.readyToScheduleAt) {
      k7WorkingDays = await calcWorkingDays(event.readyToScheduleAt, now);
    }

    let nextStatus = event.thesisProject.projectStatus;
    if (result === "LULUS_BERSYARAT_REVISI") {
      nextStatus = "DEFENSE_REVISION";
    } else if (result === "TIDAK_LULUS") {
      nextStatus = "RESEARCH_IN_PROGRESS";
    }

    await prisma.$transaction(async (tx) => {
      await tx.academicEvent.update({
        where: { id: eventId },
        data: {
          eventResult: result,
          actualExecutedAt: now, // Titik akhir K7
          minutesOfEventNotes: notes || event.minutesOfEventNotes,
        },
      });

      if (nextStatus !== event.thesisProject.projectStatus) {
        await tx.thesisProject.update({
          where: { id: event.thesisProjectId },
          data: { projectStatus: nextStatus },
        });
      }
    });

    return apiSuccess(`Keputusan Sidang '${result}' berhasil disimpan. Status skripsi: ${nextStatus}.`, {
      data: {
        academic_event_id: eventId,
        event_result: result,
        next_project_status: nextStatus,
        k7_actual_executed_at: now,
        k7_duration_working_days: k7WorkingDays,
      },
    });
  } catch (error: any) {
    console.error("Error POST /api/v1/events/defense/[id]/result:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat menyimpan hasil Sidang Skripsi.",
      status: 500,
    });
  }
}

