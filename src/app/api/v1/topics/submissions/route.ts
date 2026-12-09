import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * GET /api/v1/topics/submissions
 * Daftar pengajuan topik sesuai peran beserta indikator sisa SLA Timer (P1 | K1, K3)
 */
export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get("status"); // PENDING, APPROVED, REJECTED

    let whereClause: any = {};

    if (user.role === "MAHASISWA") {
      whereClause = {
        thesisProject: {
          studentId: user.userId,
        },
      };
    } else if (user.role === "DOSEN") {
      // Dosen melihat pengajuan di mana mereka menjadi Calon Pembimbing 1 atau Calon Pembimbing 2
      whereClause = {
        OR: [
          { proposedSupervisor1Id: user.userId },
          { proposedSupervisor2Id: user.userId },
          { thesisProject: { supervisor1Id: user.userId } },
        ],
      };
    }
    // KAPRODI dan ADMIN_PRODI melihat semua pengajuan topik

    if (statusFilter) {
      whereClause.finalDecisionStatus = statusFilter;
    }

    const submissions = await prisma.topicSubmission.findMany({
      where: whereClause,
      include: {
        thesisProject: {
          include: {
            student: {
              select: {
                id: true,
                identityNumber: true,
                fullName: true,
                email: true,
              },
            },
            researchField: true,
            supervisor1: {
              select: {
                id: true,
                identityNumber: true,
                fullName: true,
              },
            },
          },
        },
        proposedSupervisor1: {
          select: {
            id: true,
            identityNumber: true,
            fullName: true,
          },
        },
        proposedSupervisor2: {
          select: {
            id: true,
            identityNumber: true,
            fullName: true,
          },
        },
      },
      orderBy: { submittedAt: "desc" },
    });

    const now = new Date();

    const formatted = submissions.map((sub) => {
      const isPending = sub.finalDecisionStatus === "PENDING";
      const isOverdue = isPending && now > sub.slaDeadlineAt;
      const msLeft = sub.slaDeadlineAt.getTime() - now.getTime();
      const hoursLeft = Math.max(0, Math.floor(msLeft / (1000 * 60 * 60)));

      return {
        id: sub.id,
        thesis_project_id: sub.thesisProjectId,
        student: sub.thesisProject.student,
        research_field: sub.thesisProject.researchField,
        submission_cycle_number: sub.submissionCycleNumber,
        proposed_title: sub.proposedTitle,
        supervisor_1: sub.proposedSupervisor1 || sub.thesisProject.supervisor1,
        supervisor_2: sub.proposedSupervisor2,
        draft_proposal_file_url: sub.draftProposalFileUrl,
        is_auto_format_valid: sub.isAutoFormatValid,
        consultation_date_with_advisor: sub.consultationDateWithAdvisor,
        validation_status: {
          sup1_status: sub.sup1ValidationStatus,
          sup1_validated_at: sub.sup1ValidatedAt,
          sup2_status: sub.sup2ValidationStatus,
          sup2_validated_at: sub.sup2ValidatedAt,
          kaprodi_status: sub.kaprodiApprovalStatus,
          kaprodi_approved_at: sub.kaprodiApprovedAt,
          final_decision_status: sub.finalDecisionStatus,
        },
        timestamps: {
          submitted_at: sub.submittedAt.toISOString(),
          sla_deadline_at: sub.slaDeadlineAt.toISOString(),
          decided_at: sub.decidedAt?.toISOString() || null,
        },
        sla_info: {
          is_overdue: isOverdue,
          hours_remaining: hoursLeft,
          status_badge: !isPending
            ? "COMPLETED"
            : isOverdue
            ? "OVERDUE"
            : hoursLeft <= 24
            ? "EXPIRING_SOON"
            : "ON_TRACK",
        },
        rejection_notes: sub.rejectionNotes,
      };
    });

    // Sekaligus kembalikan daftar proyek aktif sesuai peran agar halaman Revisi, KHS, Kajur, & Validasi Riset selalu sinkron
    let projectWhere: any = {};
    if (user.role === "MAHASISWA") {
      projectWhere = { studentId: user.userId };
    } else if (user.role === "DOSEN") {
      projectWhere = {
        OR: [{ supervisor1Id: user.userId }, { supervisor2Id: user.userId }],
      };
    }

    const projects = await prisma.thesisProject.findMany({
      where: projectWhere,
      include: {
        student: {
          select: {
            id: true,
            identityNumber: true,
            fullName: true,
            email: true,
          },
        },
        researchField: true,
        supervisor1: { select: { id: true, identityNumber: true, fullName: true } },
        supervisor2: { select: { id: true, identityNumber: true, fullName: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    // Jika yang login adalah DOSEN, sertakan ringkasan sisa kuota bimbingan real-time (read-only)
    let lecturerQuotaSummary: any = null;
    if (user.role === "DOSEN") {
      const lecturer = await prisma.user.findUnique({
        where: { id: user.userId },
        select: {
          supervisionQuota: true,
          researchField: { select: { id: true, code: true, name: true } },
        },
      });
      if (lecturer) {
        const activeSupervisionsCount = projects.filter(
          (p) => !["TOPIC_SUBMISSION", "COMPLETED_GRADED", "EXPIRED_CHANGE_TOPIC"].includes(p.projectStatus)
        ).length;
        lecturerQuotaSummary = {
          supervision_quota: lecturer.supervisionQuota,
          active_supervisions_count: activeSupervisionsCount,
          research_field: lecturer.researchField,
          is_quota_full: lecturer.supervisionQuota <= 0,
        };
      }
    }

    return apiSuccess("Daftar pengajuan topik berhasil diambil.", {
      data: {
        total: formatted.length,
        submissions: formatted,
        projects,
        lecturer_quota_summary: lecturerQuotaSummary,
      },
    });
  } catch (error: any) {
    return apiError({
      errorCode: "SERVER_ERROR",
      message: "Gagal mengambil daftar pengajuan topik.",
      details: { error: error.message },
      status: 500,
    });
  }
}

