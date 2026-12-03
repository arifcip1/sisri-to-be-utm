import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";
import { calcWorkingDays } from "@/lib/working-days";

/**
 * PATCH /api/v1/guidance-logs/{id}/validate
 * Validasi log bimbingan oleh Dosen Pembimbing (Kunci permanen first_decision_at K2)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    // Role check: Hanya Dosen yang bersangkutan, Kaprodi, atau Admin
    if (user.role !== "DOSEN" && user.role !== "KAPRODI" && user.role !== "ADMIN_PRODI") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya Dosen Pembimbing yang memiliki wewenang memvalidasi log bimbingan ini.",
        status: 403,
      });
    }

    const body = await req.json();
    const { decision, notes } = body;

    if (!decision || !["APPROVED", "NEEDS_REVISION", "REJECTED"].includes(decision)) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: "Keputusan harus bernilai APPROVED atau NEEDS_REVISION.",
        status: 400,
      });
    }

    const log = await prisma.guidanceLog.findUnique({
      where: { id },
      include: {
        thesisProject: {
          include: {
            student: true,
          },
        },
      },
    });

    if (!log) {
      return apiError({
        errorCode: "NOT_FOUND",
        message: "Log bimbingan tidak ditemukan.",
        status: 404,
      });
    }

    // Pastikan jika dosen biasa, dosen tersebut adalah pembimbing yang ditugaskan
    if (user.role === "DOSEN" && log.supervisorId !== user.userId) {
      return apiError({
        errorCode: "FORBIDDEN_SUPERVISOR",
        message: "Anda bukan dosen pembimbing yang ditugaskan untuk memvalidasi log bimbingan ini.",
        status: 403,
      });
    }

    const now = new Date();
    const normalizedDecision = decision === "REJECTED" ? "NEEDS_REVISION" : decision;

    // Persiapkan data pembaruan
    const updateData: any = {
      validationStatus: normalizedDecision,
      lecturerFeedback: notes || null,
    };

    // =========================================================================
    // GUARDRAIL AGENTS.md: Write-Once Rule for K2 (guidance_logs.first_decision_at)
    // When a lecturer validates a guidance log (APPROVED or NEEDS_REVISION),
    // set first_decision_at = NOW() ONLY IF first_decision_at IS NULL.
    // Never overwrite it on subsequent edits.
    // =========================================================================
    if (!log.firstDecisionAt) {
      updateData.firstDecisionAt = now;
    }

    if (normalizedDecision === "APPROVED") {
      updateData.approvedAt = now;
    }

    const updatedLog = await prisma.guidanceLog.update({
      where: { id },
      data: updateData,
      include: {
        supervisor: {
          select: { id: true, fullName: true, identityNumber: true },
        },
        thesisProject: {
          select: { id: true, currentTitle: true },
        },
      },
    });

    // Hitung durasi respon dosen dalam Hari Kerja untuk metrik K2
    let responseWorkingDays = 0;
    if (updatedLog.firstDecisionAt && updatedLog.submittedAt) {
      responseWorkingDays = await calcWorkingDays(updatedLog.submittedAt, updatedLog.firstDecisionAt);
    }

    return apiSuccess(`Log bimbingan berhasil divalidasi dengan status ${normalizedDecision}.`, {
      data: updatedLog,
      meta: {
        k2_first_decision_at: updatedLog.firstDecisionAt,
        k2_response_working_days: responseWorkingDays,
        sla_met: updatedLog.firstDecisionAt ? updatedLog.firstDecisionAt <= updatedLog.slaDeadlineAt : false,
      },
    });
  } catch (error: any) {
    console.error("Error PATCH /api/v1/guidance-logs/[id]/validate:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat memvalidasi log bimbingan.",
      status: 500,
    });
  }
}
