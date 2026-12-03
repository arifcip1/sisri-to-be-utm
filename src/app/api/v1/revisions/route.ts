import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * GET /api/v1/revisions
 * Mengambil daftar siklus revisi (Sempro atau Sidang) beserta approvals & checklist rubrik.
 * Jika yang login adalah DOSEN, hanya tampilkan siklus revisi di mana dosen tersebut adalah Penguji terjadwal!
 */
export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    const { searchParams } = new URL(req.url);
    const academicEventId = searchParams.get("academic_event_id") || undefined;
    const projectId = searchParams.get("project_id") || undefined;
    const stage = searchParams.get("stage") || undefined;

    const whereClause: any = {};
    if (academicEventId) {
      whereClause.academicEventId = academicEventId;
    }
    if (stage) {
      whereClause.revisionStage = stage;
    }
    if (projectId) {
      whereClause.academicEvent = {
        thesisProjectId: projectId,
      };
    }

    // Contextual RBAC: Mahasiswa hanya melihat miliknya, Dosen hanya melihat revisi yang ia uji
    if (user.role === "MAHASISWA") {
      whereClause.academicEvent = {
        ...(whereClause.academicEvent || {}),
        thesisProject: { studentId: user.userId },
      };
    } else if (user.role === "DOSEN") {
      whereClause.approvals = {
        some: {
          examinerId: user.userId,
        },
      };
    }

    const cycles = await prisma.revisionCycle.findMany({
      where: whereClause,
      include: {
        academicEvent: {
          include: {
            thesisProject: {
              include: {
                student: { select: { id: true, fullName: true, identityNumber: true } },
              },
            },
            examiners: {
              where: { attendanceStatus: { not: "ABSENT_REPLACED" } },
              include: {
                lecturer: { select: { id: true, fullName: true, identityNumber: true } },
              },
            },
          },
        },
        approvals: {
          include: {
            examiner: { select: { id: true, fullName: true, identityNumber: true } },
          },
          orderBy: { id: "asc" },
        },
      },
      orderBy: [{ submittedAt: "desc" }],
    });

    return apiSuccess("Daftar siklus revisi berhasil dimuat.", {
      data: {
        revisions: cycles,
        total: cycles.length,
      },
    });
  } catch (err: any) {
    console.error("Error in GET /revisions:", err);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: err.message || "Gagal memuat data revisi.",
      status: 500,
    });
  }
}
