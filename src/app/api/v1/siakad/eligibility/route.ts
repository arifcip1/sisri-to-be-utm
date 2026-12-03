import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * GET /api/v1/siakad/eligibility
 * Cek otomatis syarat >= 120 SKS, MK Wajib, status MBKM Riset, KRS Skripsi, & Dosen Wali (FR-1.1)
 */
export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    // Resolve target student ID (allow lecturers/admin to query specific student via query param ?student_id=...)
    const { searchParams } = new URL(req.url);
    const queryStudentId = searchParams.get("student_id");
    const targetStudentId =
      user.role === "MAHASISWA" ? user.userId : queryStudentId || user.userId;

    const record = await prisma.siakadStudentRecord.findUnique({
      where: { studentId: targetStudentId },
      include: {
        student: {
          select: {
            id: true,
            identityNumber: true,
            fullName: true,
            email: true,
          },
        },
        academicAdvisor: {
          select: {
            id: true,
            identityNumber: true,
            fullName: true,
            email: true,
            phoneWhatsapp: true,
            supervisionQuota: true,
          },
        },
      },
    });

    if (!record) {
      return apiError({
        errorCode: "STUDENT_RECORD_NOT_FOUND",
        message: "Data akademik mahasiswa tidak ditemukan di pangkalan data SIAKAD.",
        status: 404,
      });
    }

    // Active thesis project
    const activeProject = await prisma.thesisProject.findFirst({
      where: { studentId: targetStudentId },
      include: {
        researchField: true,
        supervisor1: { select: { id: true, fullName: true, identityNumber: true } },
        supervisor2: { select: { id: true, fullName: true, identityNumber: true } },
        topicSubmissions: {
          orderBy: { submissionCycleNumber: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Hitung log bimbingan PRE_SEMPRO APPROVED untuk tombol pintar di Dashboard
    const approvedPreSemproCount = activeProject
      ? await prisma.guidanceLog.count({
          where: {
            thesisProjectId: activeProject.id,
            guidancePhase: "PRE_SEMPRO",
            validationStatus: "APPROVED",
          },
        })
      : 0;

    const isRegulerEligible =
      record.totalSksCompleted >= 120 && record.mandatoryCoursesPassed;
    const isMbkmEligible = record.isMbkmResearchCompleted;
    const canInitiateThesis = isRegulerEligible || isMbkmEligible;

    return apiSuccess("Data prasyarat akademik SIAKAD berhasil diambil.", {
      data: {
        student: record.student,
        academic_advisor_dospem_1: record.academicAdvisor,
        academic_metrics: {
          total_sks_completed: record.totalSksCompleted,
          required_min_sks: 120,
          mandatory_courses_passed: record.mandatoryCoursesPassed,
          is_mbkm_research_completed: record.isMbkmResearchCompleted,
          mbkm_research_title: record.mbkmResearchTitle,
          mbkm_report_url: record.mbkmReportUrl,
          is_thesis_krs_taken: record.isThesisKrsTaken,
          active_semester_code: record.activeSemesterCode,
        },
        eligibility: {
          is_reguler_eligible: isRegulerEligible,
          is_mbkm_eligible: isMbkmEligible,
          can_initiate_thesis: canInitiateThesis,
          ineligibility_reason: !canInitiateThesis
            ? "Mahasiswa belum memenuhi syarat SKS minimal 120 dan kelulusan mata kuliah wajib, serta bukan peserta MBKM Riset."
            : null,
        },
        approved_pre_sempro_count: approvedPreSemproCount,
        // Alias camelCase penuh untuk kompatibilitas halaman bimbingan, sempro, riset-monitoring, sidang
        activeThesisProject: activeProject,
        current_project: activeProject
          ? {
              id: activeProject.id,
              project_status: activeProject.projectStatus,
              entry_path: activeProject.entryPath,
              current_title: activeProject.currentTitle,
              research_field: activeProject.researchField,
              supervisor_1: activeProject.supervisor1,
              supervisor_2: activeProject.supervisor2,
              first_topic_submitted_at: activeProject.firstTopicSubmittedAt,
              research_started_at: activeProject.researchStartedAt,
              min_defense_eligible_date: activeProject.minDefenseEligibleDate,
              max_research_deadline_at: activeProject.maxResearchDeadlineAt,
              research_validated_by_sup1_at: activeProject.researchValidatedBySup1At,
              research_validated_by_sup2_at: activeProject.researchValidatedBySup2At,
              latest_submission: activeProject.topicSubmissions[0] || null,
            }
          : null,
      },
      meta: {
        timestamp: new Date().toISOString(),
        project_status: activeProject?.projectStatus || "BELUM_ADA_PROYEK",
      },
    });
  } catch (error: any) {
    return apiError({
      errorCode: "SERVER_ERROR",
      message: "Gagal mengambil data prasyarat SIAKAD.",
      details: { error: error.message },
      status: 500,
    });
  }
}

