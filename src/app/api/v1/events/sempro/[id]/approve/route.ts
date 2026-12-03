import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";
import { ParallelSchedulerService } from "@/lib/services/ParallelSchedulerService";

/**
 * PATCH /api/v1/events/sempro/{id}/approve
 * 11. Persetujuan paralel Sempro (P3 | K4)
 *
 * Parallel Join (+):
 * Saat Dospem 1, Dospem 2, dan Kaprodi semuanya berstatus APPROVED,
 * sistem secara ACID mentrigger auto-scheduling ruangan dan alokasi dewan penguji
 * serta merekam ready_to_schedule_at (titik awal K4).
 */
export async function PATCH(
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
        message: "Hanya Dosen Pembimbing atau Kaprodi yang dapat memberikan persetujuan Sempro.",
        status: 403,
      });
    }

    const body = await req.json();
    const { status, notes } = body;

    if (!status || !["APPROVED", "REJECTED"].includes(status)) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: "Status persetujuan harus APPROVED atau REJECTED.",
        status: 400,
      });
    }

    const event = await prisma.academicEvent.findUnique({
      where: { id: eventId },
      include: {
        thesisProject: {
          include: {
            supervisor1: true,
            supervisor2: true,
            student: true,
          },
        },
      },
    });

    if (!event || event.eventType !== "SEMPRO") {
      return apiError({
        errorCode: "EVENT_NOT_FOUND",
        message: "Data pendaftaran Seminar Proposal tidak ditemukan.",
        status: 404,
      });
    }

    const { supervisor1Id, supervisor2Id } = event.thesisProject;
    const now = new Date();
    const updateData: any = {};

    let roleApproved = "";

    if (user.role === "KAPRODI" || user.role === "ADMIN_PRODI") {
      updateData.kaprodiApprovalStatus = status;
      updateData.kaprodiApprovedAt = now;
      roleApproved = "KAPRODI";
    } else if (user.userId === supervisor1Id) {
      updateData.sup1ApprovalStatus = status;
      updateData.sup1ApprovedAt = now;
      roleApproved = "DOSPEM_1";
    } else if (user.userId === supervisor2Id) {
      updateData.sup2ApprovalStatus = status;
      updateData.sup2ApprovedAt = now;
      roleApproved = "DOSPEM_2";
    } else {
      return apiError({
        errorCode: "FORBIDDEN_APPROVER",
        message: "Anda bukan Dospem 1, Dospem 2, maupun Kaprodi untuk mahasiswa ini.",
        status: 403,
      });
    }

    if (notes) {
      updateData.minutesOfEventNotes = notes;
    }

    // Update status approval aktor tersebut
    const updatedEvent = await prisma.academicEvent.update({
      where: { id: eventId },
      data: updateData,
    });

    // =========================================================================
    // PARALLEL JOIN (+) CHECK:
    // Cek apakah Branch 1 (sistem) dan seluruh cabang Branch 2 telah APPROVED
    // =========================================================================
    const isBranch1Valid = updatedEvent.verifyKrsAndPrereqStatus;
    const isSup1Approved = updatedEvent.sup1ApprovalStatus === "APPROVED";
    const isSup2Approved = updatedEvent.sup2ApprovalStatus === "APPROVED";
    const isKaprodiApproved = updatedEvent.kaprodiApprovalStatus === "APPROVED";

    const isParallelJoinCompleted =
      isBranch1Valid && isSup1Approved && isSup2Approved && isKaprodiApproved;

    let scheduleResult = null;

    if (isParallelJoinCompleted && !updatedEvent.scheduledStartAt) {
      // Jalankan ACID Auto-Scheduling Ruangan dan Penguji
      scheduleResult = await ParallelSchedulerService.autoScheduleEvent(eventId, "SEMPRO");
    }

    return apiSuccess(
      `Persetujuan Sempro dari ${roleApproved} berhasil disimpan.${
        isParallelJoinCompleted
          ? " Parallel Join (+) lengkap! Jadwal Sempro & Dewan Penguji otomatis dialokasikan."
          : " Menunggu persetujuan cabang paralel lainnya."
      }`,
      {
        data: {
          academic_event_id: eventId,
          parallel_join_completed: isParallelJoinCompleted,
          status_branches: {
            system_prereq: updatedEvent.verifyKrsAndPrereqStatus,
            dospem_1: updatedEvent.sup1ApprovalStatus,
            dospem_2: updatedEvent.sup2ApprovalStatus,
            kaprodi: updatedEvent.kaprodiApprovalStatus,
          },
          schedule_allocated: scheduleResult,
        },
      }
    );
  } catch (error: any) {
    console.error("Error PATCH /api/v1/events/sempro/[id]/approve:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat memproses persetujuan Sempro.",
      status: 500,
    });
  }
}

