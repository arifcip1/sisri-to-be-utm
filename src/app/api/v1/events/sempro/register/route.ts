import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import os from "os";

/**
 * POST /api/v1/events/sempro/register
 * 10. Daftar Sempro & pecah Parallel Gateway (Verifikasi Sistem + Request Approval Aktor) (P3 | K4)
 *
 * Guard:
 * Reject dengan 422 MIN_GUIDANCE_NOT_MET jika jumlah guidance_logs dengan
 * guidance_phase = 'PRE_SEMPRO' dan validation_status = 'APPROVED' kurang dari 4.
 */
export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "MAHASISWA" && user.role !== "ADMIN_PRODI") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya mahasiswa atau admin prodi yang dapat mendaftarkan Seminar Proposal.",
        status: 403,
      });
    }

    const contentType = req.headers.get("content-type") || "";
    let manuscriptFileUrl: string | null = null;
    let thesisProjectId: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      thesisProjectId = (formData.get("thesis_project_id") as string) || undefined;
      const file = formData.get("manuscript_file") as File | null;

      if (!file || file.size === 0) {
        return apiError({
          errorCode: "FILE_REQUIRED",
          message: "Naskah proposal skripsi (PDF) wajib diunggah.",
          status: 400,
        });
      }

      if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
        return apiError({
          errorCode: "INVALID_FILE_FORMAT",
          message: "Berkas naskah proposal skripsi harus berformat PDF.",
          status: 400,
        });
      }

      if (file.size > 20 * 1024 * 1024) {
        return apiError({
          errorCode: "FILE_TOO_LARGE",
          message: "Ukuran berkas naskah proposal melebihi batas maksimal 20MB.",
          status: 400,
        });
      }

      const safeName = `sempro_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      manuscriptFileUrl = `/uploads/${safeName}`;
      const fileBuffer = Buffer.from(await file.arrayBuffer());
      try {
        const publicDir = path.join(process.cwd(), "public", "uploads");
        await mkdir(publicDir, { recursive: true });
        await writeFile(path.join(publicDir, safeName), fileBuffer);
      } catch {}
      try {
        const tmpDir = path.join(os.tmpdir(), "sisri-uploads");
        await mkdir(tmpDir, { recursive: true });
        await writeFile(path.join(tmpDir, safeName), fileBuffer);
      } catch {}
    } else {
      const body = await req.json();
      thesisProjectId = body.thesis_project_id;
      manuscriptFileUrl = body.manuscript_file_url;
      if (!manuscriptFileUrl) {
        return apiError({
          errorCode: "FILE_REQUIRED",
          message: "Tautan naskah proposal skripsi wajib dilampirkan.",
          status: 400,
        });
      }
    }

    // 1. Cari proyek skripsi aktif mahasiswa
    const activeThesis = await prisma.thesisProject.findFirst({
      where: thesisProjectId
        ? { id: thesisProjectId }
        : { studentId: user.userId, projectStatus: { not: "EXPIRED_CHANGE_TOPIC" } },
      include: {
        guidanceLogs: true,
        academicEvents: {
          where: { eventType: "SEMPRO" },
          orderBy: { attemptNumber: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!activeThesis) {
      return apiError({
        errorCode: "PROJECT_NOT_FOUND",
        message: "Proyek skripsi aktif tidak ditemukan.",
        status: 404,
      });
    }

    // Pastikan status proyek adalah GUIDANCE_PROPOSAL (atau mengulang dari SEMPRO sebelumnya)
    if (
      activeThesis.projectStatus !== "GUIDANCE_PROPOSAL" &&
      activeThesis.projectStatus !== "TOPIC_SUBMISSION"
    ) {
      return apiError({
        errorCode: "INVALID_PROJECT_STATUS",
        message: `Pendaftaran Sempro tidak diizinkan pada status skripsi saat ini: ${activeThesis.projectStatus}.`,
        status: 422,
      });
    }

    // =========================================================================
    // GUARD STRICT AGENTS.md (P3 | K4):
    // Reject with 422 MIN_GUIDANCE_NOT_MET if count of guidance_logs with
    // guidance_phase = 'PRE_SEMPRO' and validation_status = 'APPROVED' is < 4
    // =========================================================================
    const approvedPreSemproLogs = activeThesis.guidanceLogs.filter(
      (log) => log.guidancePhase === "PRE_SEMPRO" && log.validationStatus === "APPROVED"
    );

    if (approvedPreSemproLogs.length < 4) {
      return apiError({
        errorCode: "MIN_GUIDANCE_NOT_MET",
        message: `Pendaftaran Sempro ditolak otomatis. Anda baru memiliki ${approvedPreSemproLogs.length} dari minimal 4 catatan bimbingan Pra-Sempro yang disetujui (APPROVED) oleh Dosen Pembimbing.`,
        details: {
          approved_logs_count: approvedPreSemproLogs.length,
          required_count: 4,
          remaining_count: 4 - approvedPreSemproLogs.length,
        },
        status: 422,
      });
    }

    // Cek attempt number untuk pendaftaran Sempro
    const lastSempro = activeThesis.academicEvents[0];
    const attemptNumber = (lastSempro?.attemptNumber ?? 0) + 1;

    const now = new Date();

    // =========================================================================
    // ALUR PERSETUJUAN BERTAHAP (SEQUENTIAL):
    // Tahap 1: Sistem memverifikasi syarat bimbingan & validitas berkas (selesai)
    // Tahap 2: Menunggu persetujuan Dospem 1 & Dospem 2
    // Tahap 3: Setelah kedua pembimbing ACC, terbuka untuk persetujuan Kaprodi
    // =========================================================================
    const newEvent = await prisma.academicEvent.create({
      data: {
        thesisProjectId: activeThesis.id,
        eventType: "SEMPRO",
        attemptNumber,
        manuscriptFileUrl: manuscriptFileUrl!,
        verifyKrsAndPrereqStatus: true, // Tahap 1: Terverifikasi otomatis oleh sistem
        prereqVerifiedAt: now,
        sup1ApprovalStatus: "PENDING", // Tahap 2: Persetujuan Dospem 1
        sup2ApprovalStatus: "PENDING", // Tahap 2: Persetujuan Dospem 2
        kaprodiApprovalStatus: "PENDING", // Tahap 3: Persetujuan Kaprodi (terkunci sampai Dospem 1 & 2 ACC)
        registeredAt: now,
        eventResult: "PENDING",
      },
    });

    // Perbarui status proyek menjadi SEMPRO_REGISTERED
    await prisma.thesisProject.update({
      where: { id: activeThesis.id },
      data: { projectStatus: "SEMPRO_REGISTERED" },
    });

    return apiSuccess(
      "Pendaftaran Seminar Proposal berhasil diajukan. Alur Persetujuan Bertahap aktif: menunggu persetujuan Dospem 1 & Dospem 2 sebelum diteruskan ke Kaprodi.",
      {
        data: {
          academic_event_id: newEvent.id,
          event_type: newEvent.eventType,
          attempt_number: newEvent.attemptNumber,
          prereq_verified: true,
          project_status: "SEMPRO_REGISTERED",
          approval_requests: {
            dospem_1: "PENDING",
            dospem_2: "PENDING",
            kaprodi: "PENDING",
          },
        },
        status: 201,
      }
    );
  } catch (error: any) {
    console.error("Error POST /api/v1/events/sempro/register:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat memproses pendaftaran Seminar Proposal.",
      status: 500,
    });
  }
}

