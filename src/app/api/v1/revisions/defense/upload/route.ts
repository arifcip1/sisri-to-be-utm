import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";
import { addWorkingDays } from "@/lib/working-days";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import os from "os";

/**
 * POST /api/v1/revisions/defense/upload
 * 21. Unggah paket revisi pascasidang satu pintu (tanpa duplikasi pra-upload) & set SLA 3 hari kerja (TIMER-04)
 *
 * Rules (P7 | K8):
 * - Project harus berstatus DEFENSE_REVISION atau event result LULUS_BERSYARAT_REVISI.
 * - Single-door (P7): Tidak ada tahap pra-upload terpisah; mahasiswa langsung unggah naskah revisi + catatan perubahan.
 * - cycle_number otomatis naik (siklus 1 dievaluasi untuk KPI K8).
 * - SLA Timer non-interrupting: sla_deadline_at = +3 hari kerja (TIMER-04).
 * - Otomatis buat baris revision_approvals berstatus PENDING untuk setiap penguji.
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
        revisedFileUrl = `/uploads/revisions/defense/${safeName}`;
        const fileBuffer = Buffer.from(await uploaded.arrayBuffer());
        try {
          const publicDir = path.join(process.cwd(), "public", "uploads", "revisions", "defense");
          await mkdir(publicDir, { recursive: true });
          await writeFile(path.join(publicDir, safeName), fileBuffer);
        } catch {}
        try {
          const tmpDir = path.join(os.tmpdir(), "sisri-uploads", "revisions", "defense");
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
        message: "ID Sidang Skripsi (academic_event_id) wajib diisi.",
        status: 400,
      });
    }

    if (!revisedFileUrl) {
      revisedFileUrl = `/uploads/revisions/defense/revisi-sidang-${Date.now()}.pdf`;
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

    if (!event || event.eventType !== "SIDANG") {
      return apiError({
        errorCode: "EVENT_NOT_FOUND",
        message: "Data Sidang Skripsi tidak ditemukan.",
        status: 404,
      });
    }

    if (user.role === "MAHASISWA" && event.thesisProject.studentId !== user.id) {
      return apiError({
        errorCode: "FORBIDDEN",
        message: "Anda tidak berhak mengunggah revisi skripsi mahasiswa lain.",
        status: 403,
      });
    }

    const validStatus =
      event.thesisProject.projectStatus === "DEFENSE_REVISION" ||
      event.eventResult === "LULUS_BERSYARAT_REVISI";

    if (!validStatus) {
      return apiError({
        errorCode: "INVALID_STATE",
        message: `Tidak dapat mengunggah revisi. Status skripsi saat ini adalah '${event.thesisProject.projectStatus}', bukan 'DEFENSE_REVISION'.`,
        status: 422,
      });
    }

    const existingCyclesCount = await prisma.revisionCycle.count({
      where: { academicEventId: event.id, revisionStage: "SIDANG" },
    });
    const cycleNumber = existingCyclesCount + 1;

    const now = new Date();
    // SLA TIMER-04: +3 Hari Kerja
    const slaDeadlineAt = await addWorkingDays(now, 3);

    let examinerUserIds = event.examiners.map((e) => e.lecturerId);
    if (examinerUserIds.length === 0) {
      examinerUserIds = [event.thesisProject.supervisor1Id, event.thesisProject.supervisor2Id];
    }

    const newCycle = await prisma.$transaction(async (tx) => {
      const cycle = await tx.revisionCycle.create({
        data: {
          academicEventId: event.id,
          revisionStage: "SIDANG",
          cycleNumber,
          revisedFileUrl,
          studentChangeLog: studentChangeLog || "Naskah revisi pascasidang skripsi lengkap dengan matriks perubahan.",
          submittedAt: now,
          slaDeadlineAt,
          cycleDecisionStatus: "PENDING",
        },
      });

      for (const examinerId of examinerUserIds) {
        await tx.revisionApproval.create({
          data: {
            revisionCycleId: cycle.id,
            examinerId,
            approvalStatus: "PENDING",
          },
        });
      }

      if (event.thesisProject.projectStatus !== "DEFENSE_REVISION") {
        await tx.thesisProject.update({
          where: { id: event.thesisProjectId },
          data: { projectStatus: "DEFENSE_REVISION" },
        });
      }

      return cycle;
    });

    return apiSuccess("Paket revisi Sidang Skripsi berhasil diunggah satu pintu. SLA Timer 3 Hari Kerja aktif.", {
      data: {
        cycle_id: newCycle.id,
        academic_event_id: event.id,
        revision_stage: "SIDANG",
        cycle_number: cycleNumber,
        submitted_at: now,
        sla_deadline_at: slaDeadlineAt,
        cycle_decision_status: "PENDING",
        examiners_count: examinerUserIds.length,
      },
      status: 201,
    });
  } catch (err: any) {
    console.error("Error in POST /revisions/defense/upload:", err);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: err.message || "Gagal mengunggah paket revisi sidang.",
      status: 500,
    });
  }
}

