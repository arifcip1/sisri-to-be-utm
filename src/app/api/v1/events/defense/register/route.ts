import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import os from "os";

/**
 * POST /api/v1/events/defense/register
 * 18. Daftar Sidang & pecah Parallel Gateway (P6 | K7)
 *
 * STRICT GUARDS (AGENTS.md):
 * 1. Both research_validated_by_sup1_at and research_validated_by_sup2_at MUST NOT be null.
 * 2. CURRENT_DATE >= min_defense_eligible_date (otherwise reject with 422 DEFENSE_COOLDOWN_ACTIVE).
 * 3. siakad_student_records.is_thesis_krs_taken == true (otherwise reject with 422 KRS_THESIS_NOT_TAKEN).
 */
export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "MAHASISWA" && user.role !== "ADMIN_PRODI") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya mahasiswa atau admin prodi yang dapat mendaftarkan Sidang Skripsi.",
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
          message: "Naskah lengkap skripsi (PDF) wajib diunggah.",
          status: 400,
        });
      }

      if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
        return apiError({
          errorCode: "INVALID_FILE_FORMAT",
          message: "Berkas naskah skripsi harus berformat PDF.",
          status: 400,
        });
      }

      const safeName = `defense_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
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
          message: "Tautan berkas naskah skripsi wajib disertakan.",
          status: 400,
        });
      }
    }

    // 1. Ambil proyek skripsi aktif mahasiswa
    const activeThesis = await prisma.thesisProject.findFirst({
      where: thesisProjectId
        ? { id: thesisProjectId }
        : { studentId: user.userId, projectStatus: { not: "EXPIRED_CHANGE_TOPIC" } },
      include: {
        student: {
          include: {
            siakadRecord: true,
          },
        },
        academicEvents: {
          where: { eventType: "SIDANG" },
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

    const now = new Date();

    // =========================================================================
    // GUARD 1: Research Validated by Sup1 & Sup2
    // =========================================================================
    if (!activeThesis.researchValidatedBySup1At || !activeThesis.researchValidatedBySup2At) {
      return apiError({
        errorCode: "RESEARCH_NOT_VALIDATED",
        message: "Pendaftaran Sidang ditolak. Hasil penelitian skripsi belum divalidasi lengkap oleh Dosen Pembimbing 1 dan Dosen Pembimbing 2.",
        details: {
          sup1_validated: activeThesis.researchValidatedBySup1At !== null,
          sup2_validated: activeThesis.researchValidatedBySup2At !== null,
        },
        status: 422,
      });
    }

    // =========================================================================
    // GUARD 2: Jeda Minimal 2 Bulan Cooldown (min_defense_eligible_date)
    // =========================================================================
    if (activeThesis.minDefenseEligibleDate && now < activeThesis.minDefenseEligibleDate) {
      const remainingDays = Math.ceil(
        (activeThesis.minDefenseEligibleDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
      return apiError({
        errorCode: "DEFENSE_COOLDOWN_ACTIVE",
        message: `Pendaftaran Sidang ditolak. Masa penelitian minimal 2 bulan pasca-Sempro belum terpenuhi (${remainingDays} hari tersisa hingga tanggal ${activeThesis.minDefenseEligibleDate.toLocaleDateString("id-ID")}).`,
        details: {
          min_eligible_date: activeThesis.minDefenseEligibleDate,
          remaining_days: remainingDays,
        },
        status: 422,
      });
    }

    // =========================================================================
    // GUARD 3: KRS Skripsi SIAKAD Aktif (is_thesis_krs_taken)
    // =========================================================================
    const siakad = activeThesis.student.siakadRecord;
    if (!siakad || !siakad.isThesisKrsTaken) {
      return apiError({
        errorCode: "KRS_THESIS_NOT_TAKEN",
        message: "Pendaftaran Sidang ditolak. Status mata kuliah Skripsi pada KRS SIAKAD semester aktif belum terdaftar atau belum disetujui Dosen Wali.",
        status: 422,
      });
    }

    const lastDefense = activeThesis.academicEvents[0];
    const attemptNumber = (lastDefense?.attemptNumber ?? 0) + 1;

    // =========================================================================
    // ALUR PERSETUJUAN BERTAHAP UNTUK SIDANG:
    // Tahap 1: Sistem memverifikasi syarat KRS & Cooldown 2 bulan (lolos)
    // Tahap 2: Persetujuan Dospem 1 & Dospem 2
    // Tahap 3: Persetujuan Kaprodi -> Auto-Schedule
    // =========================================================================
    const newDefenseEvent = await prisma.academicEvent.create({
      data: {
        thesisProjectId: activeThesis.id,
        eventType: "SIDANG",
        attemptNumber,
        manuscriptFileUrl: manuscriptFileUrl!,
        verifyKrsAndPrereqStatus: true,
        prereqVerifiedAt: now,
        sup1ApprovalStatus: "PENDING",
        sup2ApprovalStatus: "PENDING",
        kaprodiApprovalStatus: "PENDING",
        registeredAt: now,
        eventResult: "PENDING",
      },
    });

    await prisma.thesisProject.update({
      where: { id: activeThesis.id },
      data: { projectStatus: "DEFENSE_REGISTERED" },
    });

    return apiSuccess(
      "Pendaftaran Sidang Skripsi berhasil! Syarat KRS & jeda 2 bulan terverifikasi otomatis. Alur Persetujuan Bertahap aktif: menunggu Dospem 1 & 2, lalu Kaprodi.",
      {
        data: {
          academic_event_id: newDefenseEvent.id,
          event_type: newDefenseEvent.eventType,
          attempt_number: newDefenseEvent.attemptNumber,
          prereq_verified: true,
          project_status: "DEFENSE_REGISTERED",
        },
        status: 201,
      }
    );
  } catch (error: any) {
    console.error("Error POST /api/v1/events/defense/register:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat memproses pendaftaran Sidang Skripsi.",
      status: 500,
    });
  }
}

