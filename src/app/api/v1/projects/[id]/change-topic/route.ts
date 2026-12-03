import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * POST /api/v1/projects/{id}/change-topic
 * 17. Batalkan topik kedaluwarsa (> 2 semester) & mulai pengajuan topik baru
 *
 * GUARDRAIL AGENTS.md (K10 Write-Once):
 * Even if the topic is rejected or expires after 2 semesters (EXPIRED_CHANGE_TOPIC),
 * NEVER reset first_topic_submitted_at.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    const project = await prisma.thesisProject.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return apiError({
        errorCode: "PROJECT_NOT_FOUND",
        message: "Proyek skripsi tidak ditemukan.",
        status: 404,
      });
    }

    // Role check: Mahasiswa pemilik proyek, Kaprodi, atau Admin
    if (user.role === "MAHASISWA" && project.studentId !== user.userId) {
      return apiError({
        errorCode: "FORBIDDEN_PROJECT_ACCESS",
        message: "Anda tidak memiliki akses ke proyek skripsi ini.",
        status: 403,
      });
    }

    const body = await req.json().catch(() => ({}));
    const reason = body.reason || "Batas waktu penelitian 2 semester terlampaui (P5 Timeout).";

    // Simpan status baru ke TOPIC_SUBMISSION tanpa mengubah firstTopicSubmittedAt
    const updatedProject = await prisma.thesisProject.update({
      where: { id: projectId },
      data: {
        projectStatus: "TOPIC_SUBMISSION",
        cancelledReason: reason,
        researchStartedAt: null,
        minDefenseEligibleDate: null,
        maxResearchDeadlineAt: null,
        researchValidatedBySup1At: null,
        researchValidatedBySup2At: null,
        // firstTopicSubmittedAt DIBIARKAN UTUH SESUAI KONTRAK K10 WRITE-ONCE!
      },
    });

    return apiSuccess("Proyek skripsi diatur ulang ke tahap Pengajuan Topik Baru (K10 terjaga).", {
      data: {
        thesis_project_id: projectId,
        project_status: updatedProject.projectStatus,
        k10_first_topic_submitted_at: updatedProject.firstTopicSubmittedAt,
        cancelled_reason: updatedProject.cancelledReason,
      },
    });
  } catch (error: any) {
    console.error("Error POST /api/v1/projects/[id]/change-topic:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat membatalkan topik skripsi.",
      status: 500,
    });
  }
}

