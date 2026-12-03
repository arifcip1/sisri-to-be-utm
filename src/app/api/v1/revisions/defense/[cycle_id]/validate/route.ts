import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * PATCH /api/v1/revisions/defense/{cycle_id}/validate
 * 22. Validasi paket revisi Sidang dengan rubrik standar (Evaluasi K8 & pemicu hitung nilai akhir)
 *
 * Rules:
 * - Dosen Penguji memeriksa naskah revisi sidang berdasarkan 4 kriteria rubrik standar:
 *   1. Kesesuaian Rumusan Masalah
 *   2. Kelengkapan Metodologi dan Dataset
 *   3. Tata Tulis dan Sitasi Jurnal
 *   4. Perbaikan Sesuai Berita Acara
 * - Keputusan: APPROVED atau RETURNED_FOR_REVISION.
 * - Jika seluruh penguji APPROVED:
 *   - cycle_decision_status = 'APPROVED_COMPLETE'
 *   - Siklus 1 dicatat sebagai keberhasilan validasi pertama (KPI K8).
 *   - Membuka kesiapan untuk pengesahan & penetapan nilai akhir KHS SIAKAD.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ cycle_id: string }> }
) {
  try {
    const { cycle_id: cycleId } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "DOSEN" && user.role !== "KAPRODI" && user.role !== "ADMIN_PRODI") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya Dosen Penguji, Kaprodi, atau Admin yang dapat memvalidasi revisi sidang.",
        status: 403,
      });
    }

    const body = await req.json();
    const {
      rubric_criteria_checklist,
      approval_status,
      revision_notes,
      examiner_id,
    } = body;

    const validStatuses = ["APPROVED", "RETURNED_FOR_REVISION"];
    if (!approval_status || !validStatuses.includes(approval_status)) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: `Status persetujuan harus salah satu dari: ${validStatuses.join(", ")}.`,
        status: 400,
      });
    }

    const cycle = await prisma.revisionCycle.findUnique({
      where: { id: cycleId },
      include: {
        academicEvent: {
          include: {
            thesisProject: true,
            examiners: true,
          },
        },
        approvals: true,
      },
    });

    if (!cycle) {
      return apiError({
        errorCode: "CYCLE_NOT_FOUND",
        message: "Siklus revisi sidang tidak ditemukan.",
        status: 404,
      });
    }

    const targetExaminerId = examiner_id || user.id;
    const approval = cycle.approvals.find((a) => a.examinerId === targetExaminerId);

    if (!approval) {
      return apiError({
        errorCode: "NOT_AN_EXAMINER",
        message: "Anda tidak terdaftar sebagai Dewan Penguji terjadwal pada siklus revisi sidang ini.",
        status: 403,
      });
    }

    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      await tx.revisionApproval.update({
        where: { id: approval!.id },
        data: {
          rubricCriteriaChecklist: rubric_criteria_checklist
            ? JSON.stringify(rubric_criteria_checklist)
            : approval!.rubricCriteriaChecklist,
          revisionNotes: revision_notes || approval!.revisionNotes,
          approvalStatus: approval_status,
          validatedAt: now,
        },
      });

      const allApprovals = await tx.revisionApproval.findMany({
        where: { revisionCycleId: cycle.id },
      });

      const hasRejection = allApprovals.some((a) => a.approvalStatus === "RETURNED_FOR_REVISION");
      const allApproved = allApprovals.length > 0 && allApprovals.every((a) => a.approvalStatus === "APPROVED");

      let updatedCycleStatus = cycle.cycleDecisionStatus;

      if (hasRejection) {
        updatedCycleStatus = "REJECTED_NEEDS_REWORK";
        await tx.revisionCycle.update({
          where: { id: cycle.id },
          data: {
            cycleDecisionStatus: updatedCycleStatus,
            cycleCompletedAt: now,
          },
        });
      } else if (allApproved) {
        updatedCycleStatus = "APPROVED_COMPLETE";
        await tx.revisionCycle.update({
          where: { id: cycle.id },
          data: {
            cycleDecisionStatus: updatedCycleStatus,
            cycleCompletedAt: now,
          },
        });
      }

      return {
        updatedCycleStatus,
        allApproved,
        hasRejection,
      };
    });

    return apiSuccess(`Validasi rubrik revisi sidang berhasil disimpan (${approval_status}).`, {
      data: {
        cycle_id: cycle.id,
        revision_stage: cycle.revisionStage,
        cycle_number: cycle.cycleNumber,
        examiner_id: targetExaminerId,
        approval_status,
        cycle_decision_status: result.updatedCycleStatus,
        validated_at: now,
      },
    });
  } catch (err: any) {
    console.error("Error in PATCH /revisions/defense/[cycle_id]/validate:", err);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: err.message || "Gagal memvalidasi revisi sidang.",
      status: 500,
    });
  }
}

