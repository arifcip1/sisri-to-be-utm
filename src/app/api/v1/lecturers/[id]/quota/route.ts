import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * PATCH /api/v1/lecturers/{id}/quota
 * Perbarui nilai supervisionQuota dosen tertentu (UC-P6 — Khusus ADMIN_PRODI)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: lecturerId } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "ADMIN_PRODI") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya Admin Prodi yang berwenang mengubah kuota bimbingan dosen.",
        status: 403,
      });
    }

    const body = await req.json();
    const parsedQuota = Number(body.supervision_quota);

    if (!Number.isInteger(parsedQuota) || parsedQuota < 0 || parsedQuota > 100) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: "Kuota bimbingan harus berupa bilangan bulat antara 0 hingga 100.",
        status: 400,
      });
    }

    const targetLecturer = await prisma.user.findUnique({
      where: { id: lecturerId },
      select: { id: true, role: true, fullName: true },
    });

    if (!targetLecturer || targetLecturer.role !== "DOSEN") {
      return apiError({
        errorCode: "LECTURER_NOT_FOUND",
        message: "Dosen tidak ditemukan.",
        status: 404,
      });
    }

    const updated = await prisma.user.update({
      where: { id: lecturerId },
      data: { supervisionQuota: parsedQuota },
      select: {
        id: true,
        identityNumber: true,
        fullName: true,
        supervisionQuota: true,
        researchField: { select: { id: true, code: true, name: true } },
      },
    });

    return apiSuccess(`Kuota bimbingan ${updated.fullName} berhasil diperbarui menjadi ${updated.supervisionQuota}.`, {
      data: {
        id: updated.id,
        identity_number: updated.identityNumber,
        full_name: updated.fullName,
        supervision_quota: updated.supervisionQuota,
        research_field: updated.researchField,
        is_quota_full: updated.supervisionQuota <= 0,
      },
    });
  } catch (error: any) {
    return apiError({
      errorCode: "SERVER_ERROR",
      message: "Gagal memperbarui kuota bimbingan dosen.",
      details: { error: error.message },
      status: 500,
    });
  }
}
