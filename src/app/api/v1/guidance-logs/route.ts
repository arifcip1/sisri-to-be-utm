import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";
import { addWorkingDays } from "@/lib/working-days";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import os from "os";

/**
 * GET /api/v1/guidance-logs
 * Ambil riwayat log bimbingan beserta counter syarat minimal 4 log APPROVED (P2 | K2)
 */
export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    const { searchParams } = new URL(req.url);
    const thesisProjectIdParam = searchParams.get("thesis_project_id");
    const supervisorIdParam = searchParams.get("supervisor_id");
    const phaseParam = searchParams.get("guidance_phase");

    let targetProjectId = thesisProjectIdParam;

    // Jika mahasiswa dan tidak mengirim thesis_project_id, ambil proyek aktif mahasiswa
    if (user.role === "MAHASISWA" && !targetProjectId) {
      const activeProject = await prisma.thesisProject.findFirst({
        where: {
          studentId: user.userId,
          projectStatus: { not: "EXPIRED_CHANGE_TOPIC" },
        },
        orderBy: { createdAt: "desc" },
      });
      if (!activeProject) {
        return apiSuccess("Belum ada proyek skripsi aktif.", {
          data: {
            logs: [],
            summary: {
              approvedPreSemproCount: 0,
              isSemproEligible: false,
              remainingToSempro: 4,
              approvedResearchCount: 0,
            },
          },
        });
      }
      targetProjectId = activeProject.id;
    }

    const whereClause: any = {};
    if (targetProjectId) {
      whereClause.thesisProjectId = targetProjectId;
    }
    if (supervisorIdParam) {
      whereClause.supervisorId = supervisorIdParam;
    }
    if (phaseParam) {
      whereClause.guidancePhase = phaseParam;
    }

    // Jika dosen dan tidak ada filter spesifik, tampilkan log yang diarahkan ke dosen ini
    if (user.role === "DOSEN" && !targetProjectId && !supervisorIdParam) {
      whereClause.supervisorId = user.userId;
    }

    const logs = await prisma.guidanceLog.findMany({
      where: whereClause,
      include: {
        supervisor: {
          select: {
            id: true,
            fullName: true,
            identityNumber: true,
          },
        },
        thesisProject: {
          select: {
            id: true,
            currentTitle: true,
            projectStatus: true,
            student: {
              select: {
                id: true,
                fullName: true,
                identityNumber: true,
              },
            },
          },
        },
      },
      orderBy: [{ guidanceDate: "desc" }, { sessionNumber: "desc" }],
    });

    // Kalkulasi Counter Syarat Sempro (P2: >= 4 log PRE_SEMPRO dengan status APPROVED)
    let approvedPreSemproCount = 0;
    let approvedResearchCount = 0;

    if (targetProjectId) {
      const allProjectLogs = await prisma.guidanceLog.findMany({
        where: { thesisProjectId: targetProjectId },
        select: { guidancePhase: true, validationStatus: true },
      });

      approvedPreSemproCount = allProjectLogs.filter(
        (l) => l.guidancePhase === "PRE_SEMPRO" && l.validationStatus === "APPROVED"
      ).length;

      approvedResearchCount = allProjectLogs.filter(
        (l) => l.guidancePhase === "RESEARCH_AND_PRE_DEFENSE" && l.validationStatus === "APPROVED"
      ).length;
    }

    const isSemproEligible = approvedPreSemproCount >= 4;
    const remainingToSempro = Math.max(0, 4 - approvedPreSemproCount);

    return apiSuccess("Riwayat log bimbingan berhasil diambil.", {
      data: {
        logs,
        summary: {
          approvedPreSemproCount,
          isSemproEligible,
          remainingToSempro,
          approvedResearchCount,
        },
      },
    });
  } catch (error: any) {
    console.error("Error GET /api/v1/guidance-logs:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat mengambil riwayat log bimbingan.",
      status: 500,
    });
  }
}

/**
 * POST /api/v1/guidance-logs
 * Input catatan log bimbingan mahasiswa & aktifkan SLA Timer 2 hari kerja (TIMER-02 | K2)
 */
export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "MAHASISWA" && user.role !== "ADMIN_PRODI") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya mahasiswa yang dapat mengajukan catatan log bimbingan.",
        status: 403,
      });
    }

    const contentType = req.headers.get("content-type") || "";
    let supervisorId: string;
    let guidancePhase: string;
    let guidanceDateStr: string;
    let method: string;
    let discussionSummary: string;
    let progressFileUrl: string | null = null;
    let thesisProjectId: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      supervisorId = formData.get("supervisor_id") as string;
      guidancePhase = (formData.get("guidance_phase") as string) || "PRE_SEMPRO";
      guidanceDateStr = formData.get("guidance_date") as string;
      method = (formData.get("method") as string) || "OFFLINE";
      discussionSummary = formData.get("discussion_summary") as string;
      thesisProjectId = (formData.get("thesis_project_id") as string) || undefined;

      const file = formData.get("progress_file") as File | null;
      if (file && file.size > 0) {
        if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
          return apiError({
            errorCode: "INVALID_FILE_FORMAT",
            message: "Berkas draf progres bimbingan harus berformat PDF.",
            status: 400,
          });
        }
        if (file.size > 15 * 1024 * 1024) {
          return apiError({
            errorCode: "FILE_TOO_LARGE",
            message: "Ukuran berkas melebihi batas maksimal 15MB.",
            status: 400,
          });
        }
        const safeName = `guidance_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        progressFileUrl = `/uploads/${safeName}`;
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
      }
    } else {
      const body = await req.json();
      supervisorId = body.supervisor_id;
      guidancePhase = body.guidance_phase || "PRE_SEMPRO";
      guidanceDateStr = body.guidance_date;
      method = body.method || "OFFLINE";
      discussionSummary = body.discussion_summary;
      progressFileUrl = body.progress_file_url || null;
      thesisProjectId = body.thesis_project_id;
    }

    if (!supervisorId || !guidanceDateStr || !discussionSummary) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: "Supervisor, tanggal bimbingan, dan rangkuman diskusi wajib diisi.",
        status: 400,
      });
    }

    // Ambil proyek skripsi aktif mahasiswa
    const activeThesis = await prisma.thesisProject.findFirst({
      where: thesisProjectId
        ? { id: thesisProjectId }
        : { studentId: user.userId, projectStatus: { not: "EXPIRED_CHANGE_TOPIC" } },
      orderBy: { createdAt: "desc" },
    });

    if (!activeThesis) {
      return apiError({
        errorCode: "PROJECT_NOT_FOUND",
        message: "Anda belum memiliki proyek skripsi yang aktif untuk mencatat bimbingan.",
        status: 404,
      });
    }

    // Validasi pembimbing adalah Dospem 1 atau Dospem 2 dari proyek skripsi
    if (activeThesis.supervisor1Id !== supervisorId && activeThesis.supervisor2Id !== supervisorId) {
      return apiError({
        errorCode: "INVALID_SUPERVISOR",
        message: "Dosen yang dipilih bukan Dosen Pembimbing 1 maupun Dosen Pembimbing 2 pada skripsi Anda.",
        status: 422,
      });
    }

    // Tentukan nomor sesi otomatis (max sesi untuk proyek & fase ini + 1)
    const lastSession = await prisma.guidanceLog.findFirst({
      where: {
        thesisProjectId: activeThesis.id,
        guidancePhase,
      },
      orderBy: { sessionNumber: "desc" },
      select: { sessionNumber: true },
    });
    const nextSessionNumber = (lastSession?.sessionNumber ?? 0) + 1;

    // Hitung SLA Batas Waktu +2 Hari Kerja (TIMER-02)
    const now = new Date();
    const slaDeadlineAt = await addWorkingDays(now, 2);
    const guidanceDate = new Date(guidanceDateStr);

    const newLog = await prisma.guidanceLog.create({
      data: {
        thesisProjectId: activeThesis.id,
        supervisorId,
        guidancePhase,
        sessionNumber: nextSessionNumber,
        guidanceDate,
        method,
        discussionSummary,
        progressFileUrl,
        validationStatus: "PENDING",
        submittedAt: now, // Titik awal K2
        slaDeadlineAt, // SLA 2 Hari Kerja
      },
      include: {
        supervisor: {
          select: { id: true, fullName: true, identityNumber: true },
        },
      },
    });

    return apiSuccess("Catatan log bimbingan berhasil disimpan. SLA validasi 2 hari kerja diaktifkan.", {
      data: newLog,
      meta: {
        session_number: nextSessionNumber,
        sla_deadline_at: slaDeadlineAt,
      },
      status: 201,
    });
  } catch (error: any) {
    console.error("Error POST /api/v1/guidance-logs:", error);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: "Terjadi kesalahan saat menyimpan log bimbingan.",
      status: 500,
    });
  }
}
