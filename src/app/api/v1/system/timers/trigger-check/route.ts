import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * POST /api/v1/system/timers/trigger-check
 * 26. Pemicu evaluasi Boundary Timer SLA (TIMER-01 s.d. TIMER-05) & pengiriman reminder otomatis
 *
 * Rules:
 * - Non-Interrupting (TIMER-01, TIMER-02, TIMER-03, TIMER-04):
 *   Membuat record di `sla_reminders` dan mencatat pengiriman notifikasi (WA/Email/In-App).
 *   TUGAS VALIDASI DOSEN TETAP AKTIF (TIDAK DIBATALKAN).
 * - Early Warning & Interrupting (TIMER-05 - Batas Penelitian 2 Semester):
 *   1. Jika mendekati batas (H-60) dan belum dikirimi peringatan: kirim peringatan dini.
 *   2. Jika NOW() > max_research_deadline_at: ubah project_status = 'EXPIRED_CHANGE_TOPIC'.
 */
export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse } = await getAuthenticatedUser(req);
    // Jika dipanggil oleh cron background sistem internal (bisa bypass atau cek token)
    if (errorResponse && !req.headers.get("x-system-cron")) {
      return errorResponse!;
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);

    const remindersCreated: any[] = [];
    const statusChanges: any[] = [];

    // =========================================================================
    // 1. TIMER-01: Validasi Pengajuan Topik (SLA 3 Hari Kerja)
    // =========================================================================
    const overdueTopics = await prisma.topicSubmission.findMany({
      where: {
        finalDecisionStatus: "PENDING",
        slaDeadlineAt: { lt: now },
      },
      include: {
        thesisProject: {
          include: {
            supervisor1: true,
            student: true,
          },
        },
        proposedSupervisor2: true,
      },
    });

    for (const sub of overdueTopics) {
      // Tentukan target reminder (Dospem 1 atau Dospem 2 yang masih PENDING)
      let targetUserId = sub.proposedSupervisor1Id || sub.thesisProject.supervisor1Id;
      if (sub.sup1ValidationStatus === "APPROVED" && sub.sup2ValidationStatus === "PENDING") {
        targetUserId = sub.proposedSupervisor2Id;
      }

      // Cek apakah hari ini sudah dikirimi reminder untuk topik ini
      const alreadyReminded = await prisma.slaReminder.findFirst({
        where: {
          sourceType: "TOPIC",
          sourceRecordId: sub.id,
          targetUserId,
          triggeredAt: { gte: todayStart },
        },
      });

      if (!alreadyReminded) {
        const reminder = await prisma.slaReminder.create({
          data: {
            targetUserId,
            sourceType: "TOPIC",
            sourceRecordId: sub.id,
            channel: "WA",
            messageBody: `[SLA TIMER-01] Pengajuan topik "${sub.proposedTitle.substring(0, 40)}..." oleh ${sub.thesisProject.student.fullName} telah melewati batas waktu SLA 3 hari kerja. Mohon segera memvalidasi.`,
            triggeredAt: now,
            isResolved: false,
          },
        });
        remindersCreated.push({
          timer: "TIMER-01",
          sourceType: "TOPIC",
          id: reminder.id,
          targetUserId,
          title: sub.proposedTitle,
        });
      }
    }

    // =========================================================================
    // 2. TIMER-02: Validasi Log Bimbingan (SLA 2 Hari Kerja)
    // =========================================================================
    const overdueGuidance = await prisma.guidanceLog.findMany({
      where: {
        validationStatus: "PENDING",
        slaDeadlineAt: { lt: now },
      },
      include: {
        thesisProject: {
          include: { student: true },
        },
        supervisor: true,
      },
    });

    for (const log of overdueGuidance) {
      const alreadyReminded = await prisma.slaReminder.findFirst({
        where: {
          sourceType: "GUIDANCE",
          sourceRecordId: log.id,
          targetUserId: log.supervisorId,
          triggeredAt: { gte: todayStart },
        },
      });

      if (!alreadyReminded) {
        const reminder = await prisma.slaReminder.create({
          data: {
            targetUserId: log.supervisorId,
            sourceType: "GUIDANCE",
            sourceRecordId: log.id,
            channel: "WA",
            messageBody: `[SLA TIMER-02] Log bimbingan Sesi #${log.sessionNumber} mahasiswa ${log.thesisProject.student.fullName} telah melewati batas waktu SLA 2 hari kerja. Mohon segera divalidasi.`,
            triggeredAt: now,
            isResolved: false,
          },
        });
        remindersCreated.push({
          timer: "TIMER-02",
          sourceType: "GUIDANCE",
          id: reminder.id,
          targetUserId: log.supervisorId,
        });
      }
    }

    // =========================================================================
    // 3. TIMER-03: Validasi Revisi Sempro (SLA 3 Hari Kerja)
    // =========================================================================
    const overdueSemproRevisions = await prisma.revisionCycle.findMany({
      where: {
        revisionStage: "SEMPRO",
        cycleDecisionStatus: "PENDING",
        slaDeadlineAt: { lt: now },
      },
      include: {
        academicEvent: {
          include: {
            thesisProject: {
              include: { student: true },
            },
          },
        },
        approvals: {
          where: { approvalStatus: "PENDING" },
          include: { examiner: true },
        },
      },
    });

    for (const cycle of overdueSemproRevisions) {
      for (const app of cycle.approvals) {
        const alreadyReminded = await prisma.slaReminder.findFirst({
          where: {
            sourceType: "SEMPRO_REVISION",
            sourceRecordId: cycle.id,
            targetUserId: app.examinerId,
            triggeredAt: { gte: todayStart },
          },
        });

        if (!alreadyReminded) {
          const reminder = await prisma.slaReminder.create({
            data: {
              targetUserId: app.examinerId,
              sourceType: "SEMPRO_REVISION",
              sourceRecordId: cycle.id,
              channel: "EMAIL",
              messageBody: `[SLA TIMER-03] Naskah revisi proposal Siklus #${cycle.cycleNumber} mahasiswa ${cycle.academicEvent.thesisProject.student.fullName} belum divalidasi melewati 3 hari kerja.`,
              triggeredAt: now,
              isResolved: false,
            },
          });
          remindersCreated.push({
            timer: "TIMER-03",
            sourceType: "SEMPRO_REVISION",
            id: reminder.id,
            targetUserId: app.examinerId,
          });
        }
      }
    }

    // =========================================================================
    // 4. TIMER-04: Validasi Revisi Sidang (SLA 3 Hari Kerja)
    // =========================================================================
    const overdueDefenseRevisions = await prisma.revisionCycle.findMany({
      where: {
        revisionStage: "SIDANG",
        cycleDecisionStatus: "PENDING",
        slaDeadlineAt: { lt: now },
      },
      include: {
        academicEvent: {
          include: {
            thesisProject: {
              include: { student: true },
            },
          },
        },
        approvals: {
          where: { approvalStatus: "PENDING" },
          include: { examiner: true },
        },
      },
    });

    for (const cycle of overdueDefenseRevisions) {
      for (const app of cycle.approvals) {
        const alreadyReminded = await prisma.slaReminder.findFirst({
          where: {
            sourceType: "DEFENSE_REVISION",
            sourceRecordId: cycle.id,
            targetUserId: app.examinerId,
            triggeredAt: { gte: todayStart },
          },
        });

        if (!alreadyReminded) {
          const reminder = await prisma.slaReminder.create({
            data: {
              targetUserId: app.examinerId,
              sourceType: "DEFENSE_REVISION",
              sourceRecordId: cycle.id,
              channel: "EMAIL",
              messageBody: `[SLA TIMER-04] Naskah revisi sidang Siklus #${cycle.cycleNumber} mahasiswa ${cycle.academicEvent.thesisProject.student.fullName} belum divalidasi melewati batas SLA 3 hari kerja.`,
              triggeredAt: now,
              isResolved: false,
            },
          });
          remindersCreated.push({
            timer: "TIMER-04",
            sourceType: "DEFENSE_REVISION",
            id: reminder.id,
            targetUserId: app.examinerId,
          });
        }
      }
    }

    // =========================================================================
    // 5. TIMER-05: Batas Waktu Penelitian 2 Semester (P5 | Early Warning & Interrupting)
    // =========================================================================
    const activeResearchProjects = await prisma.thesisProject.findMany({
      where: {
        projectStatus: "RESEARCH_IN_PROGRESS",
        maxResearchDeadlineAt: { not: null },
      },
      include: {
        student: true,
        supervisor1: true,
      },
    });

    for (const proj of activeResearchProjects) {
      const deadline = new Date(proj.maxResearchDeadlineAt!);

      // INTERRUPTING: Jika sudah melewati batas akhir 2 semester
      if (now > deadline) {
        await prisma.thesisProject.update({
          where: { id: proj.id },
          data: {
            projectStatus: "EXPIRED_CHANGE_TOPIC",
          },
        });

        // Catat reminder pembatalan paksa
        const reminder = await prisma.slaReminder.create({
          data: {
            targetUserId: proj.studentId,
            sourceType: "RESEARCH_DEADLINE",
            sourceRecordId: proj.id,
            channel: "WA",
            messageBody: `[SLA TIMER-05 INTERRUPTING] Batas waktu penelitian skripsi 2 semester Anda telah habis. Status dialihkan ke EXPIRED_CHANGE_TOPIC. Anda wajib membatalkan dan mengajukan judul baru.`,
            triggeredAt: now,
            isResolved: false,
          },
        });

        remindersCreated.push({
          timer: "TIMER-05_INTERRUPTING",
          sourceType: "RESEARCH_DEADLINE",
          id: reminder.id,
          targetUserId: proj.studentId,
        });

        statusChanges.push({
          projectId: proj.id,
          studentName: proj.student.fullName,
          from: "RESEARCH_IN_PROGRESS",
          to: "EXPIRED_CHANGE_TOPIC",
          reason: "Melewati batas 2 semester",
        });
      }
      // EARLY WARNING: Jika sisa waktu <= 60 hari dan belum dikirimi warning
      else if (
        deadline.getTime() - now.getTime() <= 60 * 24 * 60 * 60 * 1000 &&
        !proj.deadlineWarningSentAt
      ) {
        await prisma.thesisProject.update({
          where: { id: proj.id },
          data: { deadlineWarningSentAt: now },
        });

        const reminder = await prisma.slaReminder.create({
          data: {
            targetUserId: proj.studentId,
            sourceType: "RESEARCH_DEADLINE",
            sourceRecordId: proj.id,
            channel: "WA",
            messageBody: `[SLA TIMER-05 EARLY WARNING] Sisa masa penelitian skripsi Anda tersisa kurang dari 60 hari (Batas: ${deadline.toLocaleDateString("id-ID")}). Segera selesaikan riset dan daftar Sidang Skripsi.`,
            triggeredAt: now,
            isResolved: false,
          },
        });

        remindersCreated.push({
          timer: "TIMER-05_EARLY_WARNING",
          sourceType: "RESEARCH_DEADLINE",
          id: reminder.id,
          targetUserId: proj.studentId,
        });
      }
    }

    // Ambil juga seluruh proyek yang saat ini berstatus EXPIRED_CHANGE_TOPIC agar ringkasan selalu sinkron dengan kondisi aktual DB
    const allExpiredProjects = await prisma.thesisProject.findMany({
      where: { projectStatus: "EXPIRED_CHANGE_TOPIC" },
      include: {
        student: { select: { id: true, fullName: true, identityNumber: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    return apiSuccess("Pengecekan Boundary Timer SLA berhasil dieksekusi secara menyeluruh.", {
      data: {
        triggered_at: now,
        reminders_created_count: remindersCreated.length,
        reminders_created: remindersCreated,
        status_transitions_count: statusChanges.length,
        status_transitions: statusChanges,
        total_expired_count: allExpiredProjects.length,
        expired_projects: allExpiredProjects.map((p) => ({
          projectId: p.id,
          studentName: p.student.fullName,
          studentNim: p.student.identityNumber,
          currentTitle: p.currentTitle,
          maxResearchDeadlineAt: p.maxResearchDeadlineAt,
        })),
        summary: {
          overdue_topics: overdueTopics.length,
          overdue_guidance: overdueGuidance.length,
          overdue_sempro_revisions: overdueSemproRevisions.length,
          overdue_defense_revisions: overdueDefenseRevisions.length,
          active_research_checked: activeResearchProjects.length,
          total_expired_projects: allExpiredProjects.length,
        },
      },
    });
  } catch (err: any) {
    console.error("Error in POST /system/timers/trigger-check:", err);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: err.message || "Gagal mengeksekusi pemeriksaan Boundary Timer SLA.",
      status: 500,
    });
  }
}

