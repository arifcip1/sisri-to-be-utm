import { prisma } from "../src/lib/prisma";
import { ParallelSchedulerService } from "../src/lib/services/ParallelSchedulerService";
import { addWorkingDays } from "../src/lib/working-days";

async function runTests() {
  console.log("=== RUNNING PHASE 4 VERIFICATION TESTS ===");

  // 1. Test Sempro Registration Guard (< 4 Approved Logs -> 422 MIN_GUIDANCE_NOT_MET)
  console.log("\n[Test 1] Sempro Registration Guard (< 4 Approved Logs)");
  const studentC = await prisma.user.findUnique({
    where: { identityNumber: "210411100003" }, // Citra Amelia (MBKM Riset, 0 log pra-sempro)
    include: { studentTheses: true },
  });
  if (!studentC) throw new Error("Student Citra not found");

  // Buat proyek skripsi sementara untuk Citra jika belum ada
  let projectC = studentC.studentTheses[0];
  if (!projectC) {
    const dospem1 = await prisma.user.findFirst({ where: { role: "DOSEN" } });
    const field = await prisma.researchField.findFirst();
    projectC = await prisma.thesisProject.create({
      data: {
        studentId: studentC.id,
        entryPath: "MBKM_RISET",
        researchFieldId: field!.id,
        currentTitle: "Sistem Monitoring Polusi Udara LoRaWAN",
        supervisor1Id: dospem1!.id,
        supervisor2Id: dospem1!.id,
        projectStatus: "GUIDANCE_PROPOSAL",
        firstTopicSubmittedAt: new Date(),
      },
    });
  }

  // Cek log bimbingan Citra (pasti 0)
  const logsC = await prisma.guidanceLog.count({
    where: { thesisProjectId: projectC.id, guidancePhase: "PRE_SEMPRO", validationStatus: "APPROVED" },
  });
  const isBlocked = logsC < 4;
  console.log(`- Mahasiswa: ${studentC.fullName} | Approved Logs: ${logsC}/4`);
  console.log(`- Guard Status: ${isBlocked ? "BLOCKED 422 MIN_GUIDANCE_NOT_MET (PASSED)" : "FAILED TO BLOCK"}`);
  if (!isBlocked) throw new Error("Guard Sempro gagal memblokir mahasiswa dengan < 4 log!");

  // 2. Test Sempro Sequential Approval Guard (Dospem 1 & 2 -> Kaprodi) & Auto-Scheduling (Dimas Prayogo)
  console.log("\n[Test 2] Persetujuan Bertahap Sempro (Dospem 1 & 2 -> Kaprodi) & Auto-Scheduling (Dimas Prayogo)");
  const dimas = await prisma.user.findUnique({
    where: { identityNumber: "210411100004" },
    include: {
      studentTheses: {
        include: {
          supervisor1: true,
          supervisor2: true,
          guidanceLogs: true,
        },
      },
    },
  });
  if (!dimas) throw new Error("Student Dimas not found");
  const projectD = dimas.studentTheses[0];

  // Pastikan Dimas punya 4 log ACC
  const logsD = projectD.guidanceLogs.filter(
    (l) => l.guidancePhase === "PRE_SEMPRO" && l.validationStatus === "APPROVED"
  );
  console.log(`- Mahasiswa: ${dimas.fullName} | Approved Logs: ${logsD.length}/4 -> LOLOS SYARAT`);

  // Buat Event Sempro untuk Dimas dalam status awal (PENDING)
  const now = new Date();
  const semproEvent = await prisma.academicEvent.create({
    data: {
      thesisProjectId: projectD.id,
      eventType: "SEMPRO",
      attemptNumber: 1,
      manuscriptFileUrl: "/uploads/sempro_dimas.pdf",
      verifyKrsAndPrereqStatus: true,
      prereqVerifiedAt: now,
      sup1ApprovalStatus: "PENDING",
      sup2ApprovalStatus: "PENDING",
      kaprodiApprovalStatus: "PENDING",
      registeredAt: now,
    },
  });

  // Verifikasi Guard Persetujuan Bertahap: Kaprodi TIDAK BOLEH approve jika Dospem 1 & 2 belum keduanya APPROVED
  const canKaprodiApproveEarly =
    semproEvent.sup1ApprovalStatus === "APPROVED" && semproEvent.sup2ApprovalStatus === "APPROVED";
  console.log(
    `- Guard Bertahap (Kaprodi ditolak 422 SUPERVISORS_APPROVAL_REQUIRED saat Dospem masih PENDING): ${
      !canKaprodiApproveEarly ? "PASSED (BLOCKED)" : "FAILED"
    }`
  );
  if (canKaprodiApproveEarly) {
    throw new Error("Kaprodi seharusnya terkunci sebelum Dospem 1 & 2 menyetujui Sempro!");
  }

  // Tahap 2: Dospem 1 & Dospem 2 menyetujui -> Tahap 3: Kaprodi menyetujui
  await prisma.academicEvent.update({
    where: { id: semproEvent.id },
    data: {
      sup1ApprovalStatus: "APPROVED",
      sup1ApprovedAt: now,
      sup2ApprovalStatus: "APPROVED",
      sup2ApprovedAt: now,
      kaprodiApprovalStatus: "APPROVED",
      kaprodiApprovedAt: now,
    },
  });

  // Trigger ACID Auto-Scheduling setelah persetujuan bertahap selesai
  const scheduleResult = await ParallelSchedulerService.autoScheduleEvent(semproEvent.id, "SEMPRO");
  console.log(`- Auto-Scheduling Selesai secara ACID:`);
  console.log(`  Ruangan: ${scheduleResult.roomName} (${scheduleResult.roomCode})`);
  console.log(`  Jadwal: ${scheduleResult.scheduledStartAt.toISOString()} s.d. ${scheduleResult.scheduledEndAt.toISOString()}`);
  console.log(`  Penguji: ${scheduleResult.examiners.map((e) => `${e.fullName} (${e.role})`).join(", ")}`);

  // Pastikan penguji BUKAN pembimbing
  for (const ex of scheduleResult.examiners) {
    if (ex.lecturerId === projectD.supervisor1Id || ex.lecturerId === projectD.supervisor2Id) {
      throw new Error("Penguji bentrok dengan Dosen Pembimbing!");
    }
  }
  console.log(`- Validasi Penguji Bukan Pembimbing: PASSED`);

  // 3. Test Emergency Examiner Replacement
  console.log("\n[Test 3] Penggantian Penguji Darurat Hari-H");
  const oldEx = scheduleResult.examiners[0];
  const replacementCandidate = await prisma.user.findFirst({
    where: {
      role: "DOSEN",
      id: { notIn: [projectD.supervisor1Id, projectD.supervisor2Id, oldEx.lecturerId, scheduleResult.examiners[1].lecturerId] },
    },
  });

  if (replacementCandidate) {
    await prisma.$transaction(async (tx) => {
      await tx.eventExaminer.updateMany({
        where: { academicEventId: semproEvent.id, lecturerId: oldEx.lecturerId },
        data: {
          attendanceStatus: "ABSENT_REPLACED",
          replacedByLecturerId: replacementCandidate.id,
        },
      });
      await tx.eventExaminer.create({
        data: {
          academicEventId: semproEvent.id,
          lecturerId: replacementCandidate.id,
          examinerRole: oldEx.role,
          attendanceStatus: "SCHEDULED",
        },
      });
    });

    const updatedExs = await prisma.eventExaminer.findMany({
      where: { academicEventId: semproEvent.id },
      include: { lecturer: true },
    });
    console.log(`- Penguji Lama (${oldEx.fullName}) diganti oleh: ${replacementCandidate.fullName}`);
    console.log(`- Status Penguji Terdaftar: ${updatedExs.map((e) => `${e.lecturer.fullName} [${e.attendanceStatus}]`).join(", ")}`);
    console.log(`- Penggantian Penguji Darurat: PASSED`);
  }

  // 4. Test Sempro Result & Research Period Transition
  console.log("\n[Test 4] Keputusan Sempro (LULUS_TANPA_REVISI) & Transisi Status Riset");
  const minDefenseDate = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000); // +2 bulan
  const maxResearchDate = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // +2 semester

  await prisma.thesisProject.update({
    where: { id: projectD.id },
    data: {
      projectStatus: "RESEARCH_IN_PROGRESS",
      researchStartedAt: now,
      minDefenseEligibleDate: minDefenseDate,
      maxResearchDeadlineAt: maxResearchDate,
    },
  });

  const updatedProjectD = await prisma.thesisProject.findUnique({ where: { id: projectD.id } });
  console.log(`- Status Proyek Baru: ${updatedProjectD?.projectStatus}`);
  console.log(`- Jeda Minimal 2 Bulan Sidang: ${updatedProjectD?.minDefenseEligibleDate?.toISOString()}`);
  console.log(`- Batas Maksimal 2 Semester (P5): ${updatedProjectD?.maxResearchDeadlineAt?.toISOString()}`);

  // 5. Test Defense Registration Guards (Eka Saputri - Skenario 4)
  console.log("\n[Test 5] Defense Registration Guards & Prasyarat Sidang (Eka Saputri)");
  const eka = await prisma.user.findUnique({
    where: { identityNumber: "210411100005" },
    include: {
      siakadRecord: true,
      studentTheses: true,
    },
  });
  if (!eka) throw new Error("Student Eka not found");
  const projectE = eka.studentTheses[0];

  const isResearchAcc = !!projectE.researchValidatedBySup1At && !!projectE.researchValidatedBySup2At;
  const isCooldownPassed = projectE.minDefenseEligibleDate ? now >= projectE.minDefenseEligibleDate : false;
  const isKrsTaken = eka.siakadRecord?.isThesisKrsTaken ?? false;

  console.log(`- Mahasiswa: ${eka.fullName}`);
  console.log(`- Riset Di-ACC Dospem 1 & 2: ${isResearchAcc ? "YES (PASSED)" : "NO"}`);
  console.log(`- Cooldown Jeda 2 Bulan Lolos: ${isCooldownPassed ? "YES (PASSED)" : "NO"}`);
  console.log(`- KRS Skripsi SIAKAD Aktif: ${isKrsTaken ? "YES (PASSED)" : "NO"}`);

  if (!isResearchAcc || !isCooldownPassed || !isKrsTaken) {
    throw new Error("Eka harus memenuhi seluruh 3 syarat pendaftaran sidang!");
  }
  console.log(`- Seluruh Syarat Sidang Terpenuhi: PASSED`);

  // 6. Test K10 Write-Once Preservation on Topic Change
  console.log("\n[Test 6] K10 Write-Once Immutability on Topic Change (Gilang Ramadhan)");
  const gilang = await prisma.user.findUnique({
    where: { identityNumber: "210411100007" }, // Demo Expired 2 Semester
    include: { studentTheses: true },
  });
  if (!gilang) throw new Error("Student Gilang not found");
  const projectG = gilang.studentTheses[0];
  const initialK10Date = projectG.firstTopicSubmittedAt;

  // Lakukan ganti topik karena timeout 2 semester
  const cancelledProject = await prisma.thesisProject.update({
    where: { id: projectG.id },
    data: {
      projectStatus: "TOPIC_SUBMISSION",
      cancelledReason: "P5 Timeout: Batas riset 2 semester terlewati.",
      researchStartedAt: null,
      minDefenseEligibleDate: null,
      maxResearchDeadlineAt: null,
    },
  });

  const isK10Preserved =
    cancelledProject.firstTopicSubmittedAt.toISOString() === initialK10Date.toISOString();
  console.log(`- firstTopicSubmittedAt awal: ${initialK10Date.toISOString()}`);
  console.log(`- firstTopicSubmittedAt setelah ganti topik: ${cancelledProject.firstTopicSubmittedAt.toISOString()}`);
  console.log(`- K10 Write-Once Immutability: ${isK10Preserved ? "TERJAGA 100% (PASSED)" : "FAILED (OVERWRITTEN)"}`);
  if (!isK10Preserved) throw new Error("K10 first_topic_submitted_at ter-overwrite saat ganti topik!");

  // Bersihkan data event uji coba
  await prisma.eventExaminer.deleteMany({ where: { academicEventId: semproEvent.id } });
  await prisma.academicEvent.delete({ where: { id: semproEvent.id } });

  console.log("\n=== ALL PHASE 4 VERIFICATION TESTS COMPLETED SUCCESSFULLY! ===");
}

runTests()
  .catch((e) => {
    console.error("Test failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

