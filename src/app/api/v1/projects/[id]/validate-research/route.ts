import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * PATCH /api/v1/projects/{id}/validate-research
 * 16. Validasi kelayakan hasil penelitian mahasiswa oleh Dospem 1 & Dospem 2 (Syarat Sidang)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "DOSEN" && user.role !== "KAPRODI" && user.role !== "ADMIN_PRODI") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya Dosen Pembimbing yang dapat memvalidasi kelayakan hasil riset.",
        status: 403,
      });
    }

    const project = await prisma.thesisProject.findUnique({
      where: { id: projectId },
      include: {
        student: true,
        supervisor1: true,
        supervisor2: true,
      },
    });

    if (!project) {
      return apiError({
        errorCode: "PROJECT_NOT_FOUND",
        message: "Proyek skripsi tidak ditemukan.",
        status: 404,
      });
    }

    const now = new Date();
    const updateData: any = {};
    let roleValidated = "";

    if (user.userId === project.supervisor1Id) {
      updateData.researchValidatedBySup1At = now;
      roleValidated = "Dosen Pembimbing 1";
    } else if (user.userId === project.supervisor2Id) {
      updateData.researchValidatedBySup2At = now;
      roleValidated = "Dosen Pembimbing 2";
    } else if (user.role === "KAPRODI" || user.role === "ADMIN_PRODI") {
      // Kaprodi dapat memvalidasi keduanya jika diperlukan
      updateData.researchValidatedBySup1At = now;
      updateData.researchValidatedBySup2At = now;
      roleValidated = "Kaprodi (Otorisasi Penuh)";
    } else {
      return apiError({
        errorCode: "FORBIDDEN_SUPERVISOR",
        message: "Anda bukan Dospem 1 maupun Dospem 2 untuk proyek skripsi mahasiswa ini.",
        status: 403,
      });
    }

    const updatedProject = await prisma.thesisProject.update({
      where: { id: projectId },
      data: updateData,
    });

    const isFullyValidated =
      updatedProject.researchValidatedBySup1At !== null &&
      updatedProject.researchValidatedBySup2At !== null;

    return apiSuccess(`Kelayakan riset berhasil divalidasi oleh ${roleValidated}.`, {
      data: {
        thesis_project_id: projectId,
        research_validated_by_sup1_at: updatedProject.researchValidatedBySup1At,
        research_validated_by_sup2_at: updatedProject.researchValidatedBySup2At,
        is_defense_prerequisite_met: isFullyValidated,
      },
    });
  } catch (error: any) {
    console.error("Error PATCH /api/v1/projects/[id]/validate-research:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat memvalidasi hasil penelitian.",
      status: 500,
    });
  }
}

