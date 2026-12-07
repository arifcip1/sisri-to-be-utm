import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * GET /api/v1/lecturers/availability
 * Direktori calon Dosen Pembimbing 1 & Dosen Pembimbing 2 berdasarkan bidang minat (UUID atau code) & sisa kuota aktif (Solusi P1)
 * Sekaligus mengembalikan daftar 4 Bidang Keahlian master (KK, TPL, NLP, STJ).
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const researchFieldParam = searchParams.get("research_field_id")?.trim();
    const excludeUserId = searchParams.get("exclude_user_id")?.trim();

    // Ambil master 4 bidang keahlian
    const researchFields = await prisma.researchField.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
      },
      orderBy: { name: "asc" },
    });

    const whereClause: any = {
      role: "DOSEN",
      isActive: true,
    };

    if (excludeUserId) {
      whereClause.id = { not: excludeUserId };
    }

    if (researchFieldParam) {
      // Dukung pencarian baik berdasarkan UUID maupun Code (KK, TPL, NLP, STJ)
      const matchedField = researchFields.find(
        (f) =>
          f.id === researchFieldParam ||
          f.code.toLowerCase() === researchFieldParam.toLowerCase()
      );
      if (matchedField) {
        whereClause.researchFieldId = matchedField.id;
      } else {
        whereClause.researchFieldId = researchFieldParam;
      }
    }

    const lecturers = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        identityNumber: true,
        fullName: true,
        email: true,
        phoneWhatsapp: true,
        supervisionQuota: true,
        researchField: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
      },
      orderBy: [
        { supervisionQuota: "desc" },
        { fullName: "asc" },
      ],
    });

    const formatted = lecturers.map((lec) => ({
      id: lec.id,
      identity_number: lec.identityNumber,
      full_name: lec.fullName,
      email: lec.email,
      phone_whatsapp: lec.phoneWhatsapp,
      research_field: lec.researchField,
      supervision_quota: lec.supervisionQuota,
      is_quota_full: lec.supervisionQuota <= 0,
      availability_status: lec.supervisionQuota > 0 ? "AVAILABLE" : "FULL",
    }));

    return apiSuccess("Daftar ketersediaan dosen pembimbing berhasil dimuat.", {
      data: {
        research_fields: researchFields,
        total_lecturers: formatted.length,
        available_lecturers: formatted.filter((l) => !l.is_quota_full),
        full_quota_lecturers: formatted.filter((l) => l.is_quota_full),
        lecturers: formatted,
      },
    });
  } catch (error: any) {
    return apiError({
      errorCode: "SERVER_ERROR",
      message: "Gagal mengambil ketersediaan dosen pembimbing.",
      details: { error: error.message },
      status: 500,
    });
  }
}
