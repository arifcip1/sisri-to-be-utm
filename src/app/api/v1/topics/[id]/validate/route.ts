import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * PATCH /api/v1/topics/{id}/validate
 * Validasi pengajuan topik HANYA oleh Calon Dospem 1 & Calon Dospem 2 (tanpa Kaprodi).
 * Saat keduanya menyetujui (APPROVED), status proyek masuk GUIDANCE_PROPOSAL dan
 * kuota bimbingan masing-masing dosen otomatis berkurang 1 secara atomik (idempoten).
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: submissionId } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "DOSEN") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya Dosen Pembimbing 1 dan Dosen Pembimbing 2 yang berwenang memvalidasi pengajuan topik.",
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
    const sup1Id = submission.proposedSupervisor1Id || submission.thesisProject.supervisor1Id;
    const sup2Id = submission.proposedSupervisor2Id;
    const isSupervisor1 = sup1Id === user.userId;
    const isSupervisor2 = sup2Id === user.userId;

    if (!isSupervisor1 && !isSupervisor2) {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Anda bukan Calon Dosen Pembimbing 1 maupun Calon Dosen Pembimbing 2 untuk pengajuan topik ini.",
        status: 403,
      });
    }

    // Siapkan update data sesuai dosen yang memvalidasi
    const updateData: any = {};

    if (isSupervisor1) {
      updateData.sup1ValidationStatus = status;
      updateData.sup1ValidatedAt = now;
    }
    if (isSupervisor2) {
      updateData.sup2ValidationStatus = status;
      updateData.sup2ValidatedAt = now;
    }

    // Evaluasi Keputusan Akhir State Machine (Hanya Dospem 1 & Dospem 2)
    const nextSup1 = isSupervisor1 ? status : submission.sup1ValidationStatus;
    const nextSup2 = isSupervisor2 ? status : submission.sup2ValidationStatus;

    let finalDecision = submission.finalDecisionStatus;
    let newProjectStatus = submission.thesisProject.projectStatus;
    let quotaDecremented = false;

    const updated = await prisma.$transaction(async (tx) => {
      // Baca ulang di dalam transaksi untuk menjamin idempotensi pemotongan kuota
      const currentSub = await tx.topicSubmission.findUnique({
        where: { id: submissionId },
        include: { thesisProject: true },
      });

      if (!currentSub) {
        throw new Error("NOT_FOUND");
      }

      const wasAlreadyApproved = currentSub.finalDecisionStatus === "APPROVED";

      if (status === "REJECTED") {
        finalDecision = "REJECTED";
        updateData.finalDecisionStatus = "REJECTED";
        updateData.decidedAt = now; // K1 Titik Akhir
        updateData.rejectionNotes = notes || "Pengajuan topik ditolak oleh dosen pembimbing.";
      } else if (nextSup1 === "APPROVED" && nextSup2 === "APPROVED") {
        finalDecision = "APPROVED";
        updateData.finalDecisionStatus = "APPROVED";
        updateData.decidedAt = currentSub.decidedAt || now; // K1 Titik Akhir
        newProjectStatus = "GUIDANCE_PROPOSAL";

        // Update status proyek menjadi GUIDANCE_PROPOSAL dan pastikan kedua pembimbing tersimpan
        await tx.thesisProject.update({
          where: { id: currentSub.thesisProjectId },
          data: {
            projectStatus: "GUIDANCE_PROPOSAL",
            supervisor1Id: sup1Id,
            supervisor2Id: sup2Id,
          },
        });

        // Potong kuota bimbingan masing-masing dosen sebesar 1 (hanya sekali / idempoten & tidak boleh minus)
        if (!wasAlreadyApproved) {
          await tx.user.updateMany({
            where: { id: sup1Id, supervisionQuota: { gt: 0 } },
            data: { supervisionQuota: { decrement: 1 } },
          });
          await tx.user.updateMany({
            where: { id: sup2Id, supervisionQuota: { gt: 0 } },
            data: { supervisionQuota: { decrement: 1 } },
          });
          quotaDecremented = true;
        }
      }

      return tx.topicSubmission.update({
        where: { id: submissionId },
        data: updateData,
        include: {
          thesisProject: {
            include: { student: { select: { fullName: true, identityNumber: true } } },
          },
        },
      });
    });

    const responseMessage =
      finalDecision === "APPROVED"
        ? "Pengajuan topik resmi disetujui oleh Dospem 1 & Dospem 2! Status masuk Bimbingan Proposal dan kuota bimbingan kedua dosen otomatis berkurang 1."
        : status === "REJECTED"
        ? "Pengajuan topik telah ditolak. Mahasiswa dapat mengajukan siklus perbaikan berikutnya (kuota tidak berkurang)."
        : "Persetujuan Anda tersimpan. Menunggu persetujuan dosen pembimbing lainnya — kuota bimbingan akan otomatis berkurang 1 setelah kedua pembimbing menyetujui.";

    return apiSuccess(responseMessage, {
        data: {
          topic_submission_id: updated.id,
          thesis_project_id: updated.thesisProjectId,
          student: updated.thesisProject.student,
          current_project_status: newProjectStatus,
          final_decision_status: finalDecision,
          sup1_status: updated.sup1ValidationStatus,
          sup2_status: updated.sup2ValidationStatus,
          quota_decremented: quotaDecremented,
          decided_at: updated.decidedAt?.toISOString() || null,
        },
        meta: {
          kpi_tracked: ["K1", "K3"],
          project_status: newProjectStatus,
        },
      }
    );
  } catch (error: any) {
    return apiError({
      errorCode: "SERVER_ERROR",
      message: "Gagal memproses validasi topik.",
      details: { error: error.message },
      status: 500,
    });
  }
}

