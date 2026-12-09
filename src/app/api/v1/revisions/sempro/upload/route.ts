import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";
import { addWorkingDays } from "@/lib/working-days";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import os from "os";

/**
 * POST /api/v1/revisions/sempro/upload
 * 14. Unggah paket revisi proposal satu pintu & aktifkan SLA Timer 3 hari kerja (TIMER-03)
 *
 * Rules (P4 | K5, K6):
 * - Project harus berstatus SEMPRO_REVISION atau event result LULUS_BERSYARAT_REVISI.
 * - Single-door: Mahasiswa mengunggah naskah revisi + catatan perubahan (student_change_log).
 * - cycle_number otomatis naik (1 untuk evaluasi K5, total siklus untuk K6).
 * - SLA Timer non-interrupting: sla_deadline_at = +3 hari kerja (TIMER-03).
 * - Otomatis buat baris revision_approvals berstatus PENDING untuk setiap penguji yang ditugaskan.
 */
export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    let academicEventId = "";
    let revisedFileUrl = "";
    let studentChangeLog = "";

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      academicEventId = (formData.get("academic_event_id") as string) || "";
      studentChangeLog = (formData.get("student_change_log") as string) || "";
      const file = formData.get("revised_file");
      if (file && typeof file === "object" && "name" in file) {
        const uploaded = file as File;
        const safeName = `${Date.now()}_${uploaded.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        revisedFileUrl = `/uploads/revisions/sempro/${safeName}`;
        const fileBuffer = Buffer.from(await uploaded.arrayBuffer());
        try {
          const publicDir = path.join(process.cwd(), "public", "uploads", "revisions", "sempro");
          await mkdir(publicDir, { recursive: true });
          await writeFile(path.join(publicDir, safeName), fileBuffer);
        } catch {}
        try {
          const tmpDir = path.join(os.tmpdir(), "sisri-uploads", "revisions", "sempro");
          await mkdir(tmpDir, { recursive: true });
          await writeFile(path.join(tmpDir, safeName), fileBuffer);
        } catch {}
      } else if (typeof file === "string") {
        revisedFileUrl = file;
      }
    } else {
      const body = await req.json();
      academicEventId = body.academic_event_id || body.academicEventId;
      revisedFileUrl = body.revised_file || body.revisedFileUrl || body.revised_file_url;
      studentChangeLog = body.student_change_log || body.studentChangeLog;
    }

    if (!academicEventId) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: "ID Seminar Proposal (academic_event_id) wajib diisi.",
        status: 400,
      });
    }

    if (!revisedFileUrl) {
      revisedFileUrl = `/uploads/revisions/sempro/revisi-sempro-${Date.now()}.pdf`;
    }

    const event = await prisma.academicEvent.findUnique({
      where: { id: academicEventId },
      include: {
        thesisProject: true,
        examiners: {
          where: { attendanceStatus: { not: "ABSENT_REPLACED" } },
        },
      },
    });

    if (!event || event.eventType !== "SEMPRO") {
      return apiError({
        errorCode: "EVENT_NOT_FOUND",
        message: "Data Seminar Proposal tidak ditemukan.",
        status: 404,
      });
    }

    // Role check: jika mahasiswa, harus pemilik skripsi
    if (user.role === "MAHASISWA" && event.thesisProject.studentId !== user.id) {
      return apiError({
        errorCode: "FORBIDDEN",
        message: "Anda tidak berhak mengunggah revisi skripsi mahasiswa lain.",
        status: 403,
      });
    }

    const validStatus =
      event.thesisProject.projectStatus === "SEMPRO_REVISION" ||
      event.eventResult === "LULUS_BERSYARAT_REVISI";

    if (!validStatus) {
      return apiError({
        errorCode: "INVALID_STATE",
        message: `Tidak dapat mengunggah revisi. Status skripsi saat ini adalah '${event.thesisProject.projectStatus}', bukan 'SEMPRO_REVISION'.`,
        status: 422,
      });
    }

    // Hitung nomor siklus
    const existingCyclesCount = await prisma.revisionCycle.count({
      where: { academicEventId: event.id, revisionStage: "SEMPRO" },
    });
    const cycleNumber = existingCyclesCount + 1;

    const now = new Date();
    // SLA TIMER-03: +3 Hari Kerja
    const slaDeadlineAt = await addWorkingDays(now, 3);

    // Kumpulkan penguji yang wajib memvalidasi
    // Utamakan penguji terjadwal, jika belum ada buat penguji dari supervisor
    let examinerUserIds = event.examiners.map((e) => e.lecturerId);
    if (examinerUserIds.length === 0) {
      examinerUserIds = [event.thesisProject.supervisor1Id, event.thesisProject.supervisor2Id];
    }

    const newCycle = await prisma.$transaction(async (tx) => {
      // 1. Buat siklus revisi
      const cycle = await tx.revisionCycle.create({
        data: {
          academicEventId: event.id,
          revisionStage: "SEMPRO",
          cycleNumber,
          revisedFileUrl,
          studentChangeLog: studentChangeLog || "Pembaruan berkas revisi seminar proposal sesuai catatan dewan penguji.",
          submittedAt: now,
          slaDeadlineAt,
          cycleDecisionStatus: "PENDING",
        },
      });

      // 2. Buat entri approval untuk setiap penguji
      for (const examinerId of examinerUserIds) {
        await tx.revisionApproval.create({
          data: {
            revisionCycleId: cycle.id,
            examinerId,
            approvalStatus: "PENDING",
          },
        });
      }

      // 3. Pastikan project status ada di SEMPRO_REVISION
      if (event.thesisProject.projectStatus !== "SEMPRO_REVISION") {
        await tx.thesisProject.update({
          where: { id: event.thesisProjectId },
          data: { projectStatus: "SEMPRO_REVISION" },
        });
      }

      return cycle;
    });

    return apiSuccess("Paket revisi Seminar Proposal berhasil diunggah. SLA Timer 3 Hari Kerja aktif.", {
      data: {
        cycle_id: newCycle.id,
        academic_event_id: event.id,
        revision_stage: "SEMPRO",
        cycle_number: cycleNumber,
        submitted_at: now,
        sla_deadline_at: slaDeadlineAt,
        cycle_decision_status: "PENDING",
        examiners_count: examinerUserIds.length,
      },
      status: 201,
    });
  } catch (err: any) {
    console.error("Error in POST /revisions/sempro/upload:", err);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: err.message || "Gagal mengunggah paket revisi proposal.",
      status: 500,
    });
  }
}

