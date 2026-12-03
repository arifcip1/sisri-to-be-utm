import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * GET /api/v1/master/working-calendar
 * 27. Ambil daftar kalender hari kerja dan hari libur resmi (working_calendar)
 */
export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    const { searchParams } = new URL(req.url);
    const year = searchParams.get("year") ? Number(searchParams.get("year")) : 2026;

    const startOfYear = new Date(Date.UTC(year, 0, 1));
    const endOfYear = new Date(Date.UTC(year, 11, 31, 23, 59, 59));

    const records = await prisma.workingCalendar.findMany({
      where: {
        calendarDate: {
          gte: startOfYear,
          lte: endOfYear,
        },
      },
      orderBy: { calendarDate: "asc" },
    });

    const holidays = records.filter((r) => !r.isWorkingDay);

    return apiSuccess("Daftar kalender kerja berhasil dimuat.", {
      data: {
        year,
        total_days: records.length,
        total_holidays: holidays.length,
        holidays: holidays.map((h) => ({
          date: h.calendarDate.toISOString().split("T")[0],
          description: h.holidayDescription,
        })),
        all_records: records,
      },
    });
  } catch (err: any) {
    console.error("Error in GET /master/working-calendar:", err);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: err.message || "Gagal memuat kalender kerja.",
      status: 500,
    });
  }
}

/**
 * POST /api/v1/master/working-calendar
 * 28. Tambah atau perbarui status hari libur pada tabel working_calendar
 */
export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "ADMIN_PRODI" && user.role !== "KAPRODI") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya Admin Prodi atau Kaprodi yang berwenang mengubah kalender hari kerja.",
        status: 403,
      });
    }

    const body = await req.json();
    const { date, is_working_day, holiday_description } = body;

    if (!date) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: "Tanggal kalender (date: YYYY-MM-DD) wajib diisi.",
        status: 400,
      });
    }

    const parsedDate = new Date(date);
    if (isNaN(parsedDate.getTime())) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: "Format tanggal tidak valid. Gunakan format YYYY-MM-DD.",
        status: 400,
      });
    }

    const calendarDateUtc = new Date(Date.UTC(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate()));

    const record = await prisma.workingCalendar.upsert({
      where: { calendarDate: calendarDateUtc },
      update: {
        isWorkingDay: Boolean(is_working_day),
        holidayDescription: holiday_description || null,
      },
      create: {
        calendarDate: calendarDateUtc,
        isWorkingDay: Boolean(is_working_day),
        holidayDescription: holiday_description || null,
      },
    });

    return apiSuccess("Status kalender kerja berhasil diperbarui.", {
      data: {
        date: record.calendarDate.toISOString().split("T")[0],
        is_working_day: record.isWorkingDay,
        holiday_description: record.holidayDescription,
      },
    });
  } catch (err: any) {
    console.error("Error in POST /master/working-calendar:", err);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: err.message || "Gagal memperbarui status kalender kerja.",
      status: 500,
    });
  }
}

