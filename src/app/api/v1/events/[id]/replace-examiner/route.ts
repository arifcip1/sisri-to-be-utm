import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * PATCH /api/v1/events/{id}/replace-examiner
 * 12. Ganti dosen penguji yang berhalangan hadir pada hari-H (Sempro/Sidang)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "KAPRODI" && user.role !== "ADMIN_PRODI") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya Kaprodi atau Admin Prodi yang dapat mengganti dosen penguji.",
        status: 403,
      });
    }

    const body = await req.json();
    const { old_examiner_id, new_examiner_id, reason } = body;

    if (!old_examiner_id || !new_examiner_id) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: "ID dosen penguji lama (old_examiner_id) dan dosen pengganti (new_examiner_id) wajib disertakan.",
        status: 400,
      });
    }

    if (old_examiner_id === new_examiner_id) {
      return apiError({
        errorCode: "SAME_EXAMINER",
        message: "Dosen pengganti tidak boleh sama dengan dosen yang digantikan.",
        status: 400,
      });
    }

    const event = await prisma.academicEvent.findUnique({
      where: { id: eventId },
      include: {
        thesisProject: true,
        examiners: {
          include: { lecturer: true },
        },
      },
    });

    if (!event) {
      return apiError({
        errorCode: "EVENT_NOT_FOUND",
        message: "Jadwal kegiatan akademik tidak ditemukan.",
        status: 404,
      });
    }

    // Pastikan dosen baru adalah dosen aktif dan bukan Dospem 1 / Dospem 2
    if (
      new_examiner_id === event.thesisProject.supervisor1Id ||
      new_examiner_id === event.thesisProject.supervisor2Id
    ) {
      return apiError({
        errorCode: "EXAMINER_CANNOT_BE_SUPERVISOR",
        message: "Dosen pengganti tidak boleh merupakan Dosen Pembimbing dari skripsi ini.",
        status: 422,
      });
    }

    const newLecturer = await prisma.user.findUnique({
      where: { id: new_examiner_id },
    });
    if (!newLecturer || newLecturer.role !== "DOSEN" || !newLecturer.isActive) {
      return apiError({
        errorCode: "INVALID_EXAMINER",
        message: "Dosen pengganti yang dipilih tidak valid atau tidak berstatus aktif.",
        status: 422,
      });
    }

    // Cari rekaman penugasan penguji lama
    const existingAssignment = event.examiners.find((e) => e.lecturerId === old_examiner_id);
    if (!existingAssignment) {
      return apiError({
        errorCode: "ASSIGNMENT_NOT_FOUND",
        message: "Dosen yang ingin digantikan tidak tercatat sebagai penguji pada kegiatan ini.",
        status: 404,
      });
    }

    // Update penugasan penguji lama dan tambahkan penugasan penguji baru
    await prisma.$transaction(async (tx) => {
      // Tandai penguji lama sebagai ABSENT_REPLACED
      await tx.eventExaminer.update({
        where: { id: existingAssignment.id },
        data: {
          attendanceStatus: "ABSENT_REPLACED",
          replacedByLecturerId: new_examiner_id,
        },
      });

      // Tambahkan penguji baru dengan peran yang sama
      await tx.eventExaminer.create({
        data: {
          academicEventId: eventId,
          lecturerId: new_examiner_id,
          examinerRole: existingAssignment.examinerRole,
          attendanceStatus: "SCHEDULED",
        },
      });
    });

    return apiSuccess(`Dosen penguji darurat hari-H berhasil ditetapkan: ${newLecturer.fullName}.`, {
      data: {
        academic_event_id: eventId,
        replaced_lecturer_id: old_examiner_id,
        new_examiner: {
          id: newLecturer.id,
          full_name: newLecturer.fullName,
          role: existingAssignment.examinerRole,
        },
        replacement_reason: reason || "Berhalangan hadir pada hari pelaksanaan.",
      },
    });
  } catch (error: any) {
    console.error("Error PATCH /api/v1/events/[id]/replace-examiner:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat menetapkan dosen penguji pengganti.",
      status: 500,
    });
  }
}

