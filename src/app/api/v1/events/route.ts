import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * GET /api/v1/events
 * Mengambil daftar kegiatan akademik (Sempro & Sidang) dengan filter event_type, project_id, status
 */
export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    const { searchParams } = new URL(req.url);
    const eventTypeParam = searchParams.get("event_type");
    const projectIdParam = searchParams.get("thesis_project_id") || searchParams.get("project_id");
    const statusParam = searchParams.get("status");
    const roleScope = searchParams.get("role_scope"); // "supervisor" | "examiner"

    const whereClause: any = {};

    if (eventTypeParam) {
      whereClause.eventType = eventTypeParam;
    }
    if (projectIdParam) {
      whereClause.thesisProjectId = projectIdParam;
    }
    if (statusParam) {
      whereClause.eventResult = statusParam;
    }

    // Role filtering: Mahasiswa hanya proyek sendiri; Dosen bisa filter sebagai Pembimbing atau sebagai Penguji
    if (user.role === "MAHASISWA" && !projectIdParam) {
      whereClause.thesisProject = {
        studentId: user.userId,
      };
    } else if (user.role === "DOSEN") {
      if (roleScope === "supervisor") {
        whereClause.thesisProject = {
          OR: [{ supervisor1Id: user.userId }, { supervisor2Id: user.userId }],
        };
      } else if (roleScope === "examiner") {
        whereClause.examiners = {
          some: {
            lecturerId: user.userId,
            attendanceStatus: { not: "ABSENT_REPLACED" },
          },
        };
      }
    }

    const events = await prisma.academicEvent.findMany({
      where: whereClause,
      include: {
        room: true,
        examiners: {
          include: {
            lecturer: {
              select: { id: true, fullName: true, identityNumber: true },
            },
            replacedBy: {
              select: { id: true, fullName: true, identityNumber: true },
            },
          },
        },
        assessmentScores: {
          include: {
            evaluator: {
              select: { id: true, fullName: true, identityNumber: true },
            },
          },
        },
        thesisProject: {
          include: {
            student: {
              select: { id: true, fullName: true, identityNumber: true },
            },
            supervisor1: {
              select: { id: true, fullName: true, identityNumber: true },
            },
            supervisor2: {
              select: { id: true, fullName: true, identityNumber: true },
            },
          },
        },
      },
      orderBy: { registeredAt: "desc" },
    });

    return apiSuccess("Daftar kegiatan akademik berhasil diambil.", {
      data: { events },
    });
  } catch (error: any) {
    console.error("Error GET /api/v1/events:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat mengambil daftar kegiatan akademik.",
      status: 500,
    });
  }
}

