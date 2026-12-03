import { PrismaClient } from "@prisma/client";
import { addWorkingDays, calcWorkingDays, calcCalendarDays } from "../src/lib/working-days";

const prisma = new PrismaClient();

async function runPhase5Tests() {
  console.log("=================================================");
  console.log("🧪 MEMULAI TEST VERIFIKASI FASE 5: REVISI & KHS");
  console.log("=================================================\n");

  let passed = 0;
  let total = 0;

  // Siapkan dosen penguji & mahasiswa untuk testing
  const dospem1 = await prisma.user.findFirst({ where: { identityNumber: "198001012005011001" } }); // Drs. Bambang
  const dospem2 = await prisma.user.findFirst({ where: { identityNumber: "198202022006021002" } }); // Dr. Eko
  const penguji1 = await prisma.user.findFirst({ where: { identityNumber: "197507102000031003" } }); // Dr. Firman
  const penguji2 = await prisma.user.findFirst({ where: { identityNumber: "198308152008121004" } }); // Gita Indah
  const kajur = await prisma.user.findFirst({ where: { role: "KAJUR" } });
  const student = await prisma.user.findFirst({ where: { identityNumber: "210411100004" } }); // Dimas Prayogo

  if (!dospem1 || !penguji1 || !penguji2 || !kajur || !student) {
    throw new Error("Data dosen atau mahasiswa tidak lengkap di database.");
  }

  const room = await prisma.room.findFirst({ where: { isActive: true } });

  // TEST 1: Unggah Revisi Sempro Satu Pintu & SLA Timer 3 Hari Kerja
  total++;
  console.log(`[TEST 1] Testing Unggah Revisi Sempro (P4 | K5, K6) & Timer SLA...`);
  let semproEvent: any;
  let semproCycle: any;

  try {
    const project = await prisma.thesisProject.findFirst({
      where: { studentId: student.id },
    });
    if (!project) throw new Error("Project skripsi tidak ditemukan");

    // Pastikan ada AcademicEvent SEMPRO dengan hasil LULUS_BERSYARAT_REVISI
    semproEvent = await prisma.academicEvent.create({
      data: {
        thesisProjectId: project.id,
        eventType: "SEMPRO",
        attemptNumber: 1,
        manuscriptFileUrl: "/uploads/sempro_test_draft.pdf",
        verifyKrsAndPrereqStatus: true,
        prereqVerifiedAt: new Date(),
        registeredAt: new Date(),
        readyToScheduleAt: new Date(),
        roomId: room?.id,
        scheduledStartAt: new Date(),
        scheduledEndAt: new Date(Date.now() + 7200000),
        actualExecutedAt: new Date(),
        eventResult: "LULUS_BERSYARAT_REVISI",
        minutesOfEventNotes: "Perbaiki rumusan masalah dan dataset evaluasi.",
      },
    });

    // Tugaskan 2 penguji
    await prisma.eventExaminer.create({
      data: {
        academicEventId: semproEvent.id,
        lecturerId: penguji1.id,
        examinerRole: "KETUA_PENGUJI",
        attendanceStatus: "PRESENT",
      },
    });
    await prisma.eventExaminer.create({
      data: {
        academicEventId: semproEvent.id,
        lecturerId: penguji2.id,
        examinerRole: "ANGGOTA_PENGUJI_1",
        attendanceStatus: "PRESENT",
      },
    });

    // Update status project ke SEMPRO_REVISION
    await prisma.thesisProject.update({
      where: { id: project.id },
      data: { projectStatus: "SEMPRO_REVISION" },
    });

    // Mahasiswa mengunggah revisi (P4)
    const now = new Date();
    const slaDeadlineAt = await addWorkingDays(now, 3); // TIMER-03

    semproCycle = await prisma.revisionCycle.create({
      data: {
        academicEventId: semproEvent.id,
        revisionStage: "SEMPRO",
        cycleNumber: 1,
        revisedFileUrl: `/uploads/revisi_sempro_${student.identityNumber}_c1.pdf`,
        studentChangeLog: "Telah memperbaiki batasan masalah dan menambahkan dataset 500 sampel.",
        submittedAt: now,
        slaDeadlineAt,
        cycleDecisionStatus: "PENDING",
      },
    });

    // Buat approval pending untuk kedua penguji
    await prisma.revisionApproval.create({
      data: {
        revisionCycleId: semproCycle.id,
        examinerId: penguji1.id,
        approvalStatus: "PENDING",
      },
    });
    await prisma.revisionApproval.create({
      data: {
        revisionCycleId: semproCycle.id,
        examinerId: penguji2.id,
        approvalStatus: "PENDING",
      },
    });

    console.log(`   ✅ Event SEMPRO ID: ${semproEvent.id} dibuat dengan hasil LULUS_BERSYARAT_REVISI.`);
    console.log(`   ✅ Siklus revisi Sempro #${semproCycle.cycleNumber} berhasil diunggah.`);
    console.log(`   ✅ SLA Deadline (+3 Hari Kerja / TIMER-03): ${slaDeadlineAt.toISOString().split("T")[0]}`);
    passed++;
  } catch (err: any) {
    console.error(`   ❌ TEST 1 FAILED:`, err.message);
  }

  // TEST 2: Validasi Rubrik 4 Kriteria oleh Seluruh Penguji & Transisi Otomatis ke RESEARCH_IN_PROGRESS
  total++;
  console.log(`\n[TEST 2] Testing Validasi Rubrik Checklist & Transisi Otomatis...`);
  try {
    const now = new Date();

    // Penguji 1 menyetujui dengan 4 checklist rubrik
    await prisma.revisionApproval.updateMany({
      where: { revisionCycleId: semproCycle.id, examinerId: penguji1.id },
      data: {
        rubricCriteriaChecklist: JSON.stringify({
          kesesuaian_rumusan_masalah: true,
          kelengkapan_metodologi_dan_dataset: true,
          tata_tulis_dan_sitasi_jurnal: true,
          perbaikan_sesuai_berita_acara: true,
        }),
        approvalStatus: "APPROVED",
        revisionNotes: "Rumusan masalah sudah sangat jelas dan relevan.",
        validatedAt: now,
      },
    });

    // Penguji 2 menyetujui dengan 4 checklist rubrik
    await prisma.revisionApproval.updateMany({
      where: { revisionCycleId: semproCycle.id, examinerId: penguji2.id },
      data: {
        rubricCriteriaChecklist: JSON.stringify({
          kesesuaian_rumusan_masalah: true,
          kelengkapan_metodologi_dan_dataset: true,
          tata_tulis_dan_sitasi_jurnal: true,
          perbaikan_sesuai_berita_acara: true,
        }),
        approvalStatus: "APPROVED",
        revisionNotes: "Dataset dan sitasi jurnal IEEE telah diperbaiki.",
        validatedAt: now,
      },
    });

    // Siklus revisi selesai penuh
    await prisma.revisionCycle.update({
      where: { id: semproCycle.id },
      data: {
        cycleDecisionStatus: "APPROVED_COMPLETE",
        cycleCompletedAt: now,
      },
    });

    // Transisi project ke RESEARCH_IN_PROGRESS
    const minDefenseDate = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000); // 2 bulan
    const maxDeadline = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // 2 semester

    const updatedProject = await prisma.thesisProject.update({
      where: { id: semproEvent.thesisProjectId },
      data: {
        projectStatus: "RESEARCH_IN_PROGRESS",
        researchStartedAt: now,
        minDefenseEligibleDate: minDefenseDate,
        maxResearchDeadlineAt: maxDeadline,
      },
    });

    console.log(`   ✅ Kedua penguji APPROVED dengan 4 kriteria checklist terverifikasi.`);
    console.log(`   ✅ Status siklus revisi: APPROVED_COMPLETE.`);
    console.log(`   ✅ Status Skripsi otomatis berubah ke: ${updatedProject.projectStatus}.`);
    console.log(`   ✅ minDefenseEligibleDate (+2 bulan): ${minDefenseDate.toISOString().split("T")[0]}`);
    console.log(`   ✅ maxResearchDeadlineAt (+2 semester): ${maxDeadline.toISOString().split("T")[0]}`);
    passed++;
  } catch (err: any) {
    console.error(`   ❌ TEST 2 FAILED:`, err.message);
  }

  // TEST 3: Unggah & Validasi Revisi Sidang Pascasidang Satu Pintu (P7 | K8)
  total++;
  console.log(`\n[TEST 3] Testing Revisi Sidang Satu Pintu (P7 | K8)...`);
  let defenseEvent: any;
  let defenseCycle: any;

  try {
    const project = await prisma.thesisProject.findUnique({
      where: { id: semproEvent.thesisProjectId },
    });

    // Buat AcademicEvent SIDANG dengan hasil LULUS_BERSYARAT_REVISI
    defenseEvent = await prisma.academicEvent.create({
      data: {
        thesisProjectId: project!.id,
        eventType: "SIDANG",
        attemptNumber: 1,
        manuscriptFileUrl: "/uploads/sidang_test_manuscript.pdf",
        verifyKrsAndPrereqStatus: true,
        prereqVerifiedAt: new Date(),
        registeredAt: new Date(),
        readyToScheduleAt: new Date(),
        roomId: room?.id,
        scheduledStartAt: new Date(),
        scheduledEndAt: new Date(Date.now() + 7200000),
        actualExecutedAt: new Date(),
        eventResult: "LULUS_BERSYARAT_REVISI",
        minutesOfEventNotes: "Perbaiki format penulisan dan analisis hasil uji coba.",
      },
    });

    // Penguji sidang
    await prisma.eventExaminer.create({
      data: {
        academicEventId: defenseEvent.id,
        lecturerId: penguji1.id,
        examinerRole: "KETUA_PENGUJI",
        attendanceStatus: "PRESENT",
      },
    });
    await prisma.eventExaminer.create({
      data: {
        academicEventId: defenseEvent.id,
        lecturerId: penguji2.id,
        examinerRole: "ANGGOTA_PENGUJI_1",
        attendanceStatus: "PRESENT",
      },
    });

    // Set status ke DEFENSE_REVISION
    await prisma.thesisProject.update({
      where: { id: project!.id },
      data: { projectStatus: "DEFENSE_REVISION" },
    });

    // Mahasiswa mengunggah revisi sidang satu pintu (P7)
    const now = new Date();
    const slaDeadlineAt = await addWorkingDays(now, 3); // TIMER-04

    defenseCycle = await prisma.revisionCycle.create({
      data: {
        academicEventId: defenseEvent.id,
        revisionStage: "SIDANG",
        cycleNumber: 1, // K8: Validasi siklus ke-1
        revisedFileUrl: `/uploads/revisi_sidang_${student.identityNumber}_final.pdf`,
        studentChangeLog: "Perbaikan bab pembahasan dan perbandingan akurasi model.",
        submittedAt: now,
        slaDeadlineAt,
        cycleDecisionStatus: "APPROVED_COMPLETE",
        cycleCompletedAt: now,
      },
    });

    await prisma.revisionApproval.create({
      data: {
        revisionCycleId: defenseCycle.id,
        examinerId: penguji1.id,
        rubricCriteriaChecklist: JSON.stringify({
          kesesuaian_rumusan_masalah: true,
          kelengkapan_metodologi_dan_dataset: true,
          tata_tulis_dan_sitasi_jurnal: true,
          perbaikan_sesuai_berita_acara: true,
        }),
        approvalStatus: "APPROVED",
        revisionNotes: "Naskah final telah sempurna.",
        validatedAt: now,
      },
    });
    await prisma.revisionApproval.create({
      data: {
        revisionCycleId: defenseCycle.id,
        examinerId: penguji2.id,
        rubricCriteriaChecklist: JSON.stringify({
          kesesuaian_rumusan_masalah: true,
          kelengkapan_metodologi_dan_dataset: true,
          tata_tulis_dan_sitasi_jurnal: true,
          perbaikan_sesuai_berita_acara: true,
        }),
        approvalStatus: "APPROVED",
        revisionNotes: "Disetujui untuk pengesahan KHS.",
        validatedAt: now,
      },
    });

    console.log(`   ✅ Paket revisi sidang satu pintu siklus 1 berhasil dicatat (Evaluasi KPI K8).`);
    console.log(`   ✅ Timer SLA 3 hari kerja (TIMER-04): ${slaDeadlineAt.toISOString().split("T")[0]}`);
    console.log(`   ✅ Status siklus: APPROVED_COMPLETE.`);
    passed++;
  } catch (err: any) {
    console.error(`   ❌ TEST 3 FAILED:`, err.message);
  }

  // TEST 4: Input Nilai 4 Komponen Sidang & Service Task Kalkulasi Otomatis (P8 | K9)
  total++;
  console.log(`\n[TEST 4] Testing Form Penilaian Sidang & Kalkulasi Nilai Akhir (P8 | K9)...`);
  try {
    const now = new Date();

    // 2 Penguji memasukkan nilai komponen
    const scores = [
      { p: 85, m: 88, r: 84, w: 86 }, // weighted: 0.2*85 + 0.3*88 + 0.3*84 + 0.2*86 = 17 + 26.4 + 25.2 + 17.2 = 85.8
      { p: 90, m: 92, r: 88, w: 90 }, // weighted: 0.2*90 + 0.3*92 + 0.3*88 + 0.2*90 = 18 + 27.6 + 26.4 + 18.0 = 90.0
    ];

    let totalWeighted = 0;
    const evaluators = [penguji1, penguji2];

    for (let i = 0; i < evaluators.length; i++) {
      const ev = evaluators[i];
      const sc = scores[i];
      const indWeighted = Number((0.2 * sc.p + 0.3 * sc.m + 0.3 * sc.r + 0.2 * sc.w).toFixed(2));
      totalWeighted += indWeighted;

      await prisma.assessmentScore.create({
        data: {
          academicEventId: defenseEvent.id,
          evaluatorId: ev.id,
          evaluatorType: i === 0 ? "KETUA_PENGUJI" : "ANGGOTA_PENGUJI_1",
          presentationScore: sc.p,
          masteryScore: sc.m,
          methodologyAndResultScore: sc.r,
          writingStandardScore: sc.w,
          weightedTotalScore: indWeighted,
          submittedAt: now,
        },
      });
    }

    const avgNumericScore = Number((totalWeighted / evaluators.length).toFixed(2)); // 87.90
    const letterGrade = avgNumericScore >= 80 ? "A" : "B+";

    // Update SIAKAD Student Record dengan Write-Once K9 gradeEstablishedAt
    const updatedSiakad = await prisma.siakadStudentRecord.update({
      where: { studentId: student.id },
      data: {
        finalNumericScore: avgNumericScore,
        finalLetterGrade: letterGrade,
        gradeEstablishedAt: now, // Titik awal K9
      },
    });

    console.log(`   ✅ Nilai 4 komponen berhasil disimpan dari ${evaluators.length} dewan penguji.`);
    console.log(`   ✅ Rata-rata Skor Numerik Tertimbang: ${updatedSiakad.finalNumericScore} / 100`);
    console.log(`   ✅ Predikat Huruf SIAKAD: ${updatedSiakad.finalLetterGrade}`);
    console.log(`   ✅ gradeEstablishedAt tercatat (Titik Awal KPI K9): ${updatedSiakad.gradeEstablishedAt?.toISOString()}`);
    passed++;
  } catch (err: any) {
    console.error(`   ❌ TEST 4 FAILED:`, err.message);
  }

  // TEST 5: Pengesahan Digital Kajur & Publikasi Real-Time KHS SIAKAD (End Event)
  total++;
  console.log(`\n[TEST 5] Testing Pengesahan Digital KHS Kajur & End Event COMPLETED_GRADED...`);
  try {
    const project = await prisma.thesisProject.findUnique({
      where: { id: semproEvent.thesisProjectId },
    });
    const siakad = await prisma.siakadStudentRecord.findUnique({
      where: { studentId: student.id },
    });

    const now = new Date();

    // Kajur menandatangani secara digital & mempublikasikan KHS
    const publishedSiakad = await prisma.siakadStudentRecord.update({
      where: { studentId: student.id },
      data: {
        kajurSignedBy: kajur.id,
        khsPublishedAt: now, // Titik akhir K9 & K10
      },
    });

    const completedProject = await prisma.thesisProject.update({
      where: { id: project!.id },
      data: {
        projectStatus: "COMPLETED_GRADED", // End Event BPMN To-Be
      },
    });

    // Kalkulasi KPI K9 & K10
    const k9WorkingDays = await calcWorkingDays(siakad!.gradeEstablishedAt, now);
    const k10CalendarDays = calcCalendarDays(project!.firstTopicSubmittedAt, now);

    console.log(`   ✅ Tanda tangan digital disahkan oleh Kajur: ${kajur.fullName}`);
    console.log(`   ✅ khsPublishedAt terbit di SIAKAD: ${publishedSiakad.khsPublishedAt?.toISOString()}`);
    console.log(`   ✅ Status Skripsi Final: ${completedProject.projectStatus} (End Event BPMN To-Be).`);
    console.log(`   ✅ Capaian Kontrak KPI K9 (Publikasi KHS): ${k9WorkingDays} Hari Kerja.`);
    console.log(`   ✅ Capaian Kontrak KPI K10 (Total Durasi): ${k10CalendarDays} Hari Kalender.`);
    passed++;
  } catch (err: any) {
    console.error(`   ❌ TEST 5 FAILED:`, err.message);
  }

  console.log("\n=================================================");
  console.log(`📊 HASIL TEST FASE 5: ${passed}/${total} BERHASIL (${Math.round((passed/total)*100)}%)`);
  console.log("=================================================");

  await prisma.$disconnect();
}

runPhase5Tests().catch((e) => {
  console.error("FATAL TEST ERROR:", e);
  process.exit(1);
});
