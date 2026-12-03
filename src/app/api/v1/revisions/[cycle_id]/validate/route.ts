import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * PATCH /api/v1/revisions/{cycle_id}/validate
 * 15. Validasi paket revisi Sempro berbasis checklist rubrik standar (Evaluasi K5 & K6)
 *
 * Rules:
 * - Dosen Penguji memeriksa naskah dengan checklist 4 kriteria rubrik standar:
 *   1. Kesesuaian Rumusan Masalah
 *   2. Kelengkapan Metodologi dan Dataset
 *   3. Tata Tulis dan Sitasi Jurnal
 *   4. Perbaikan Sesuai Berita Acara
 * - Keputusan: APPROVED atau RETURNED_FOR_REVISION.
 * - Jika SELURUH penguji memberikan APPROVED:
 *   - cycle_decision_status = 'APPROVED_COMPLETE'
 *   - Transisi thesis_project ke 'RESEARCH_IN_PROGRESS'
 *   - research_started_at = NOW()
 *   - min_defense_eligible_date = +2 bulan (60 hari)
 *   - max_research_deadline_at = +2 semester (12 bulan / 365 hari)
 * - Jika ada salah satu penguji RETURNED_FOR_REVISION:
 *   - cycle_decision_status = 'REJECTED_NEEDS_REWORK'
 *   - Mahasiswa wajib memperbaiki dan mengunggah siklus berikutnya (cycle_number + 1)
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
        message: "Hanya Dosen Penguji, Kaprodi, atau Admin yang dapat memvalidasi revisi.",
        status: 403,
      });
    }

    const body = await req.json();
    const {
      rubric_criteria_checklist,
      approval_status,
      revision_notes,
      examiner_id, // Opsional jika admin/kaprodi mewakili penguji tertentu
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
        message: "Siklus revisi tidak ditemukan.",
        status: 404,
      });
    }

    // Tentukan penguji yang sedang login atau ditunjuk
    const targetExaminerId = examiner_id || user.id;

    // Cari entri approval untuk penguji ini (HANYA penguji terjadwal yang diizinkan, TIDAK BOLEH auto-create penguji baru!)
    const approval = cycle.approvals.find((a) => a.examinerId === targetExaminerId);

    if (!approval) {
      return apiError({
        errorCode: "NOT_AN_EXAMINER",
        message: "Anda tidak terdaftar sebagai Dewan Penguji terjadwal pada siklus revisi ini.",
        status: 403,
      });
    }

    const now = new Date();

    // Jalankan update dalam transaksi
    const result = await prisma.$transaction(async (tx) => {
      // 1. Simpan validasi penguji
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

      // 2. Evaluasi seluruh penguji pada siklus ini
      const allApprovals = await tx.revisionApproval.findMany({
        where: { revisionCycleId: cycle.id },
      });

      const hasRejection = allApprovals.some((a) => a.approvalStatus === "RETURNED_FOR_REVISION");
      const allApproved = allApprovals.length > 0 && allApprovals.every((a) => a.approvalStatus === "APPROVED");

      let updatedCycleStatus = cycle.cycleDecisionStatus;
      let nextProjectStatus = cycle.academicEvent.thesisProject.projectStatus;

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

        // Jika tahap revisi Sempro dan seluruh penguji ACC -> Otomatis transisi ke RESEARCH_IN_PROGRESS
        if (cycle.revisionStage === "SEMPRO") {
          nextProjectStatus = "RESEARCH_IN_PROGRESS";
          const minDefenseDate = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000); // 2 bulan
          const maxDeadline = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // 2 semester (12 bulan)

          await tx.thesisProject.update({
            where: { id: cycle.academicEvent.thesisProjectId },
            data: {
              projectStatus: nextProjectStatus,
              researchStartedAt: now,
              minDefenseEligibleDate: minDefenseDate,
              maxResearchDeadlineAt: maxDeadline,
            },
          });
        }
      }

      return {
        updatedCycleStatus,
        nextProjectStatus,
        allApproved,
        hasRejection,
      };
    });

    return apiSuccess(`Validasi rubrik revisi berhasil disimpan (${approval_status}).`, {
      data: {
        cycle_id: cycle.id,
        revision_stage: cycle.revisionStage,
        cycle_number: cycle.cycleNumber,
        examiner_id: targetExaminerId,
        approval_status,
        cycle_decision_status: result.updatedCycleStatus,
        project_status: result.nextProjectStatus,
        validated_at: now,
      },
    });
  } catch (err: any) {
    console.error("Error in PATCH /revisions/[cycle_id]/validate:", err);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: err.message || "Gagal memvalidasi revisi naskah.",
      status: 500,
    });
  }
}

