import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { addWorkingDays } from "@/lib/working-days";
import { apiSuccess, apiError } from "@/lib/api-response";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import os from "os";

/**
 * POST /api/v1/topics/submit
 * Submit pengajuan topik skripsi (Reguler / MBKM), validasi format otomatis, & set SLA 3 hari kerja
 */
export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "MAHASISWA") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya mahasiswa yang diizinkan mengajukan topik skripsi.",
        status: 403,
      });
    }

    const formData = await req.formData();
    const entryPath = formData.get("entry_path") as string;
    const rawResearchField = (formData.get("research_field_id") as string)?.trim();
    const proposedTitle = (formData.get("proposed_title") as string)?.trim();
    const proposedSupervisor1Id = (formData.get("proposed_supervisor_1_id") as string)?.trim();
    const proposedSupervisor2Id = (formData.get("proposed_supervisor_2_id") as string)?.trim();
    const consultationDateStr = formData.get("consultation_date_with_advisor") as string | null;
    const file = formData.get("draft_proposal_file") as File | null;

    // 1. Validasi Input Kelengkapan
    if (!entryPath || !rawResearchField || !proposedTitle || !proposedSupervisor1Id || !proposedSupervisor2Id) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message:
          "Field entry_path, research_field_id, proposed_title, proposed_supervisor_1_id, dan proposed_supervisor_2_id wajib diisi.",
        status: 400,
      });
    }

    // 1b. Resolve Research Field (mendukung baik UUID maupun kode KK/TPL/NLP/STJ)
    const fieldRecord = await prisma.researchField.findFirst({
      where: {
        OR: [
          { id: rawResearchField },
          { code: rawResearchField.toUpperCase() },
        ],
      },
    });

    if (!fieldRecord) {
      return apiError({
        errorCode: "INVALID_RESEARCH_FIELD",
        message: "Bidang keahlian yang dipilih tidak valid. Pilih salah satu dari 4 bidang keahlian resmi.",
        status: 400,
      });
    }
    const researchFieldId = fieldRecord.id;

    // 2. Validasi Format Berkas PDF Otomatis (Service Task P1 & NFR-02)
    if (!file) {
      return apiError({
        errorCode: "INVALID_FILE_FORMAT",
        message: "File draf proposal skripsi wajib diunggah.",
        status: 400,
      });
    }

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const maxSizeBytes = 15 * 1024 * 1024; // 15 MB

    if (!isPdf || file.size > maxSizeBytes) {
      return apiError({
        errorCode: "INVALID_FILE_FORMAT",
        message: "Berkas proposal harus berformat PDF dengan ukuran maksimal 15 MB.",
        details: {
          file_name: file.name,
          file_size_bytes: file.size,
          max_allowed_bytes: maxSizeBytes,
        },
        status: 400,
      });
    }

    // 3. Cek Prasyarat SIAKAD Mahasiswa (Start Event 1 & 2)
    const siakadRecord = await prisma.siakadStudentRecord.findUnique({
      where: { studentId: user.userId },
      include: { academicAdvisor: true },
    });

    if (!siakadRecord) {
      return apiError({
        errorCode: "STUDENT_RECORD_NOT_FOUND",
        message: "Data akademik mahasiswa tidak terdaftar di SIAKAD.",
        status: 404,
      });
    }

    const isRegulerEligible = siakadRecord.totalSksCompleted >= 120 && siakadRecord.mandatoryCoursesPassed;
    const isMbkmEligible = siakadRecord.isMbkmResearchCompleted;

    if (entryPath === "REGULER" && !isRegulerEligible) {
      return apiError({
        errorCode: "SKS_OR_MK_NOT_ELIGIBLE",
        message: `Mahasiswa belum memenuhi syarat SKS minimal 120 (saat ini: ${siakadRecord.totalSksCompleted} SKS) atau mata kuliah wajib belum lulus.`,
        details: {
          total_sks_completed: siakadRecord.totalSksCompleted,
          required_min_sks: 120,
          mandatory_courses_passed: siakadRecord.mandatoryCoursesPassed,
        },
        status: 422,
      });
    }

    if (entryPath === "MBKM_RISET" && !isMbkmEligible) {
      return apiError({
        errorCode: "MBKM_NOT_COMPLETED",
        message: "Mahasiswa belum terdata menyelesaikan program MBKM Riset di SIAKAD.",
        status: 422,
      });
    }

    // 4. Validasi Calon Dosen Pembimbing 1 & 2 (Bebas pilih sesuai bidang minat & kuota aktif, tidak boleh sama)
    if (proposedSupervisor1Id === proposedSupervisor2Id) {
      return apiError({
        errorCode: "DUPLICATE_SUPERVISOR",
        message: "Calon Dosen Pembimbing 1 dan Calon Dosen Pembimbing 2 tidak boleh merupakan dosen yang sama.",
        status: 422,
      });
    }

    const [sup1, sup2] = await Promise.all([
      prisma.user.findUnique({
        where: { id: proposedSupervisor1Id },
        select: { id: true, fullName: true, supervisionQuota: true, role: true },
      }),
      prisma.user.findUnique({
        where: { id: proposedSupervisor2Id },
        select: { id: true, fullName: true, supervisionQuota: true, role: true },
      }),
    ]);

    if (!sup1 || sup1.role !== "DOSEN") {
      return apiError({
        errorCode: "LECTURER_NOT_FOUND",
        message: "Calon Dosen Pembimbing 1 tidak valid.",
        status: 404,
      });
    }

    if (!sup2 || sup2.role !== "DOSEN") {
      return apiError({
        errorCode: "LECTURER_NOT_FOUND",
        message: "Calon Dosen Pembimbing 2 tidak valid.",
        status: 404,
      });
    }

    if (sup1.supervisionQuota <= 0) {
      return apiError({
        errorCode: "SUPERVISOR_QUOTA_FULL",
        message: `Kuota bimbingan aktif untuk Calon Dospem 1 (${sup1.fullName}) telah penuh (sisa kuota: 0). Silakan pilih dosen pembimbing lain.`,
        details: {
          supervisor_slot: 1,
          supervisor_id: sup1.id,
          supervisor_name: sup1.fullName,
          supervision_quota: sup1.supervisionQuota,
        },
        status: 422,
      });
    }

    if (sup2.supervisionQuota <= 0) {
      return apiError({
        errorCode: "SUPERVISOR_QUOTA_FULL",
        message: `Kuota bimbingan aktif untuk Calon Dospem 2 (${sup2.fullName}) telah penuh (sisa kuota: 0). Silakan pilih dosen pembimbing lain.`,
        details: {
          supervisor_slot: 2,
          supervisor_id: sup2.id,
          supervisor_name: sup2.fullName,
          supervision_quota: sup2.supervisionQuota,
        },
        status: 422,
      });
    }

    // 5. Simpan File PDF ke disk lokal + /tmp serverless + simpan base64 di supportingDocsUrl (<= 3MB) agar bisa dibuka di Netlify
    const timestamp = Date.now();
    const cleanFileName = `${user.identityNumber}_PROPOSAL_${timestamp}.pdf`;
    const fileUrl = `/uploads/proposals/${cleanFileName}`;
    const fileBuffer = Buffer.from(await file.arrayBuffer());

    // 5a. Simpan ke public/uploads (berhasil di lokal; read-only di Netlify diabaikan dengan aman)
    try {
      const uploadDir = path.join(process.cwd(), "public", "uploads", "proposals");
      await mkdir(uploadDir, { recursive: true });
      await writeFile(path.join(uploadDir, cleanFileName), fileBuffer);
    } catch {
      // Abaikan pada environment read-only
    }

    // 5b. Simpan ke /tmp/sisri-uploads (writable di serverless Netlify)
    try {
      const tmpDir = path.join(os.tmpdir(), "sisri-uploads", "proposals");
      await mkdir(tmpDir, { recursive: true });
      await writeFile(path.join(tmpDir, cleanFileName), fileBuffer);
    } catch {
      // Abaikan jika gagal
    }

    // 5c. Persist konten PDF asli ke kolom supportingDocsUrl (JSON) untuk file <= 3 MB agar selalu bisa dibuka lintas instance Netlify
    const maxInlineBytes = 3 * 1024 * 1024;
    const supportingDocsPayload =
      fileBuffer.length <= maxInlineBytes
        ? JSON.stringify({
            file_name: file.name,
            file_size: fileBuffer.length,
            pdf_base64: fileBuffer.toString("base64"),
          })
        : JSON.stringify({
            file_name: file.name,
            file_size: fileBuffer.length,
          });

    const now = new Date();
    const slaDeadline = await addWorkingDays(now, 3); // Boundary Timer SLA 3 Hari Kerja (TIMER-01)

    // 6. Cek state proyek yang sudah ada & Buat/Update thesis_projects (K10 Write-once check)
    let project = await prisma.thesisProject.findFirst({
      where: { studentId: user.userId },
      include: {
        topicSubmissions: {
          orderBy: { submissionCycleNumber: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
    });

    if (project) {
      const allowedStatuses = ["TOPIC_SUBMISSION", "EXPIRED_CHANGE_TOPIC"];
      if (!allowedStatuses.includes(project.projectStatus)) {
        return apiError({
          errorCode: "PROJECT_ALREADY_ACTIVE",
          message: `Topik skripsi Anda sudah disetujui dan berada pada tahap ${project.projectStatus}. Tidak dapat mengajukan topik baru.`,
          status: 422,
        });
      }

      const latestSub = project.topicSubmissions[0];
      if (project.projectStatus === "TOPIC_SUBMISSION" && latestSub?.finalDecisionStatus === "PENDING") {
        return apiError({
          errorCode: "SUBMISSION_ALREADY_PENDING",
          message: "Anda sudah memiliki pengajuan topik yang sedang dalam proses validasi (PENDING). Mohon tunggu keputusan validator.",
          status: 422,
        });
      }
    }

    if (!project) {
      project = await prisma.thesisProject.create({
        data: {
          studentId: user.userId,
          entryPath,
          researchFieldId,
          currentTitle: proposedTitle,
          supervisor1Id: proposedSupervisor1Id,
          supervisor2Id: proposedSupervisor2Id,
          projectStatus: "TOPIC_SUBMISSION",
          firstTopicSubmittedAt: now, // K10 WRITE-ONCE TITIK AWAL
        },
        include: { topicSubmissions: true },
      });
    } else {
      // Perbarui judul & kedua calon dosen pembimbing tanpa mereset firstTopicSubmittedAt! (K10 Write-Once)
      project = await prisma.thesisProject.update({
        where: { id: project.id },
        data: {
          entryPath,
          researchFieldId,
          currentTitle: proposedTitle,
          supervisor1Id: proposedSupervisor1Id,
          supervisor2Id: proposedSupervisor2Id,
          projectStatus: "TOPIC_SUBMISSION",
        },
        include: { topicSubmissions: true },
      });
    }

    // Hitung nomor siklus pengajuan (K3)
    const previousSubmissionsCount = await prisma.topicSubmission.count({
      where: { thesisProjectId: project.id },
    });
    const cycleNumber = previousSubmissionsCount + 1;

    // 7. Simpan baris topic_submissions (Persetujuan topik hanya oleh Dospem 1 & Dospem 2)
    const submission = await prisma.topicSubmission.create({
      data: {
        thesisProjectId: project.id,
        submissionCycleNumber: cycleNumber,
        proposedTitle,
        proposedSupervisor1Id,
        proposedSupervisor2Id,
        draftProposalFileUrl: fileUrl,
        supportingDocsUrl: supportingDocsPayload,
        isAutoFormatValid: true,
        consultationDateWithAdvisor: consultationDateStr ? new Date(consultationDateStr) : null,
        kaprodiApprovalStatus: "NOT_REQUIRED",
        submittedAt: now, // K1 Titik Awal
        slaDeadlineAt: slaDeadline, // Boundary Timer 3 Hari Kerja
        finalDecisionStatus: "PENDING",
      },
      include: {
        proposedSupervisor1: { select: { id: true, fullName: true } },
        proposedSupervisor2: { select: { id: true, fullName: true } },
      },
    });

    return apiSuccess("Pengajuan topik berhasil dikirim dan lolos validasi format otomatis.", {
      data: {
        thesis_project_id: project.id,
        topic_submission_id: submission.id,
        submission_cycle_number: cycleNumber,
        is_auto_format_valid: true,
        supervisor_1: submission.proposedSupervisor1,
        supervisor_2: submission.proposedSupervisor2,
        project_status: "TOPIC_SUBMISSION",
        timestamps: {
          first_topic_submitted_at: project.firstTopicSubmittedAt.toISOString(),
          submitted_at: submission.submittedAt.toISOString(),
          sla_deadline_at: submission.slaDeadlineAt.toISOString(),
        },
      },
      meta: {
        kpi_tracked: ["K1", "K3", "K10"],
        project_status: "TOPIC_SUBMISSION",
      },
      status: 201,
    });
  } catch (error: any) {
    return apiError({
      errorCode: "SERVER_ERROR",
      message: "Gagal memproses pengajuan topik skripsi.",
      details: { error: error.message },
      status: 500,
    });
  }
}

