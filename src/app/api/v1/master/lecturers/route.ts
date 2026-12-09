import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * GET /api/v1/master/lecturers
 * Kelola Master Data Dosen & Kuota Bimbingan (UC-P6 — Khusus ADMIN_PRODI)
 */
export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "ADMIN_PRODI") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya Admin Prodi yang dapat mengakses pengelolaan master data dosen & kuota bimbingan.",
        status: 403,
      });
    }

    const [researchFields, lecturers] = await Promise.all([
      prisma.researchField.findMany({
        select: { id: true, code: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.user.findMany({
        where: { role: "DOSEN" },
        select: {
          id: true,
          identityNumber: true,
          fullName: true,
          email: true,
          phoneWhatsapp: true,
          supervisionQuota: true,
          isActive: true,
          researchField: {
            select: { id: true, code: true, name: true },
          },
          supervisedTheses1: {
            where: {
              projectStatus: { notIn: ["TOPIC_SUBMISSION", "COMPLETED_GRADED", "EXPIRED_CHANGE_TOPIC"] },
            },
            select: { id: true },
          },
          supervisedTheses2: {
            where: {
              projectStatus: { notIn: ["TOPIC_SUBMISSION", "COMPLETED_GRADED", "EXPIRED_CHANGE_TOPIC"] },
            },
            select: { id: true },
          },
        },
        orderBy: [{ researchField: { name: "asc" } }, { fullName: "asc" }],
      }),
    ]);

    const formatted = lecturers.map((lec) => ({
      id: lec.id,
      identity_number: lec.identityNumber,
      full_name: lec.fullName,
      email: lec.email,
      phone_whatsapp: lec.phoneWhatsapp,
      research_field: lec.researchField,
      supervision_quota: lec.supervisionQuota,
      active_supervisions_count: lec.supervisedTheses1.length + lec.supervisedTheses2.length,
      is_active: lec.isActive,
      is_quota_full: lec.supervisionQuota <= 0,
    }));

    return apiSuccess("Data master dosen & kuota bimbingan berhasil dimuat.", {
      data: {
        research_fields: researchFields,
        total_lecturers: formatted.length,
        lecturers: formatted,
      },
    });
  } catch (error: any) {
    return apiError({
      errorCode: "SERVER_ERROR",
      message: "Gagal memuat data master dosen.",
      details: { error: error.message },
      status: 500,
    });
  }
}

/**
 * PATCH /api/v1/master/lecturers
 * Perbarui nilai supervisionQuota dosen oleh ADMIN_PRODI (UC-P6)
 */
export async function PATCH(req: NextRequest) {
  try {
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
    const lecturerId = (body.lecturer_id as string)?.trim();
    const rawQuota = body.supervision_quota;

    if (!lecturerId) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: "Field lecturer_id wajib diisi.",
        status: 400,
      });
    }

    const parsedQuota = Number(rawQuota);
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
