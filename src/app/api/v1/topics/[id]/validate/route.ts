import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * PATCH /api/v1/topics/{id}/validate
 * Validasi pengajuan topik oleh Dospem 1, Dospem 2, atau Kaprodi (Rekam decided_at K1 & K3)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: submissionId } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role === "MAHASISWA") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Mahasiswa tidak memiliki wewenang untuk memvalidasi topik.",
        status: 403,
      });
    }

    const body = await req.json();
    const { status, notes } = body;

    if (!["APPROVED", "REJECTED"].includes(status)) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: "Status validasi harus 'APPROVED' atau 'REJECTED'.",
        status: 400,
      });
    }

    const submission = await prisma.topicSubmission.findUnique({
      where: { id: submissionId },
      include: {
        thesisProject: true,
      },
    });

    if (!submission) {
      return apiError({
        errorCode: "NOT_FOUND",
        message: "Pengajuan topik tidak ditemukan.",
        status: 404,
      });
    }

    const now = new Date();
    const isSupervisor1 = submission.thesisProject.supervisor1Id === user.userId;
    const isSupervisor2 = submission.proposedSupervisor2Id === user.userId;
    const isKaprodi = user.role === "KAPRODI";

    if (!isSupervisor1 && !isSupervisor2 && !isKaprodi) {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Anda bukan Dosen Pembimbing maupun Kaprodi untuk topik ini.",
        status: 403,
      });
    }

    // Siapkan update data sesuai siapa yang memvalidasi
    const updateData: any = {};

    if (isSupervisor1) {
      updateData.sup1ValidationStatus = status;
      updateData.sup1ValidatedAt = now;
    }
    if (isSupervisor2) {
      updateData.sup2ValidationStatus = status;
      updateData.sup2ValidatedAt = now;
    }
    if (isKaprodi) {
      updateData.kaprodiApprovalStatus = status;
      updateData.kaprodiApprovedAt = now;
    }

    // Evaluasi Keputusan Akhir State Machine
    const nextSup1 = isSupervisor1 ? status : submission.sup1ValidationStatus;
    const nextSup2 = isSupervisor2 ? status : submission.sup2ValidationStatus;
    const nextKaprodi = isKaprodi ? status : submission.kaprodiApprovalStatus;

    let finalDecision = submission.finalDecisionStatus;
    let newProjectStatus = submission.thesisProject.projectStatus;

    if (status === "REJECTED") {
      finalDecision = "REJECTED";
      updateData.finalDecisionStatus = "REJECTED";
      updateData.decidedAt = now; // K1 Titik Akhir
      updateData.rejectionNotes = notes || "Pengajuan topik ditolak oleh validator.";
      // project_status tetap TOPIC_SUBMISSION, siap untuk pengajuan siklus berikutnya (N+1)
    } else if (nextSup1 === "APPROVED" && nextSup2 === "APPROVED" && nextKaprodi === "APPROVED") {
      finalDecision = "APPROVED";
      updateData.finalDecisionStatus = "APPROVED";
      updateData.decidedAt = now; // K1 Titik Akhir
      newProjectStatus = "GUIDANCE_PROPOSAL";

      // Update status proyek menjadi GUIDANCE_PROPOSAL
      await prisma.thesisProject.update({
        where: { id: submission.thesisProjectId },
        data: { projectStatus: "GUIDANCE_PROPOSAL" },
      });
    }

    const updated = await prisma.topicSubmission.update({
      where: { id: submissionId },
      data: updateData,
      include: {
        thesisProject: {
          include: { student: { select: { fullName: true, identityNumber: true } } },
        },
      },
    });

    return apiSuccess("Validasi pengajuan topik berhasil disimpan.", {
      data: {
        topic_submission_id: updated.id,
        thesis_project_id: updated.thesisProjectId,
        student: updated.thesisProject.student,
        current_project_status: newProjectStatus,
        final_decision_status: finalDecision,
        sup1_status: updated.sup1ValidationStatus,
        sup2_status: updated.sup2ValidationStatus,
        kaprodi_status: updated.kaprodiApprovalStatus,
        decided_at: updated.decidedAt?.toISOString() || null,
      },
      meta: {
        kpi_tracked: ["K1", "K3"],
        project_status: newProjectStatus,
      },
    });
  } catch (error: any) {
    return apiError({
      errorCode: "SERVER_ERROR",
      message: "Gagal memproses validasi topik.",
      details: { error: error.message },
      status: 500,
    });
  }
}

