import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";
import { ParallelSchedulerService } from "@/lib/services/ParallelSchedulerService";

/**
 * PATCH /api/v1/events/sempro/{id}/approve
 * 11. Persetujuan Bertahap Sempro (P3 | K4)
 *
 * Alur Persetujuan Bertahap (Sequential):
 * Tahap 1: Validasi Otomatis Sistem -> Tahap 2: Persetujuan Dospem 1 & Dospem 2 ->
 * Tahap 3: Persetujuan Kaprodi -> Alokasi Otomatis Jadwal, Ruangan & Dewan Penguji (ACID).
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

    // Pengecekan Persetujuan Bertahap (Sequential):
    // Kaprodi hanya boleh menyetujui setelah Dospem 1 dan Dospem 2 keduanya APPROVED
    if (user.role === "KAPRODI" || user.role === "ADMIN_PRODI") {
      const isSup1Ready = event.sup1ApprovalStatus === "APPROVED";
      const isSup2Ready = event.sup2ApprovalStatus === "APPROVED";

      if (!isSup1Ready || !isSup2Ready) {
        return apiError({
          errorCode: "SUPERVISORS_APPROVAL_REQUIRED",
          message:
            "Persetujuan Kaprodi terkunci. Dosen Pembimbing 1 dan Dosen Pembimbing 2 harus menyetujui pendaftaran Seminar Proposal terlebih dahulu.",
          details: {
            dospem_1_status: event.sup1ApprovalStatus,
            dospem_2_status: event.sup2ApprovalStatus,
          },
          status: 422,
        });
      }

      updateData.kaprodiApprovalStatus = status;
      updateData.kaprodiApprovedAt = now;
      roleApproved = "Kaprodi";
    } else if (user.userId === supervisor1Id) {
      updateData.sup1ApprovalStatus = status;
      updateData.sup1ApprovedAt = now;
      roleApproved = "Dosen Pembimbing 1";
    } else if (user.userId === supervisor2Id) {
      updateData.sup2ApprovalStatus = status;
      updateData.sup2ApprovedAt = now;
      roleApproved = "Dosen Pembimbing 2";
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
    // PERSETUJUAN BERTAHAP CHECK:
    // Sistem (Tahap 1) -> Dospem 1 & 2 (Tahap 2) -> Kaprodi (Tahap 3) -> Auto-Schedule
    // =========================================================================
    const isBranch1Valid = updatedEvent.verifyKrsAndPrereqStatus;
    const isSup1Approved = updatedEvent.sup1ApprovalStatus === "APPROVED";
    const isSup2Approved = updatedEvent.sup2ApprovalStatus === "APPROVED";
    const isKaprodiApproved = updatedEvent.kaprodiApprovalStatus === "APPROVED";

    const isSequentialApprovalCompleted =
      isBranch1Valid && isSup1Approved && isSup2Approved && isKaprodiApproved;

    let scheduleResult = null;

    if (isSequentialApprovalCompleted && !updatedEvent.scheduledStartAt) {
      // Jalankan ACID Auto-Scheduling Ruangan dan Penguji
      scheduleResult = await ParallelSchedulerService.autoScheduleEvent(eventId, "SEMPRO");
    }

    const nextStageMsg = isSequentialApprovalCompleted
      ? " Persetujuan Bertahap selesai! Jadwal Sempro & Dewan Penguji otomatis dialokasikan."
      : isSup1Approved && isSup2Approved
      ? " Tahap pembimbing selesai — sekarang menunggu persetujuan Kaprodi (Tahap 3)."
      : " Menunggu persetujuan bertahap dari pembimbing lainnya sebelum diteruskan ke Kaprodi.";

    return apiSuccess(`Persetujuan Sempro dari ${roleApproved} berhasil disimpan.${nextStageMsg}`, {
      data: {
        academic_event_id: eventId,
        sequential_approval_completed: isSequentialApprovalCompleted,
        parallel_join_completed: isSequentialApprovalCompleted,
        status_branches: {
          system_prereq: updatedEvent.verifyKrsAndPrereqStatus,
          dospem_1: updatedEvent.sup1ApprovalStatus,
          dospem_2: updatedEvent.sup2ApprovalStatus,
          kaprodi: updatedEvent.kaprodiApprovalStatus,
        },
        schedule_allocated: scheduleResult,
      },
    });
  } catch (error: any) {
    console.error("Error PATCH /api/v1/events/sempro/[id]/approve:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat memproses persetujuan Sempro.",
      status: 500,
    });
  }
}

