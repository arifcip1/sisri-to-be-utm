import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting SISRI To-Be Database Seeder (Kelompok 8 UTM)...");

  // Clean existing tables in proper order
  await prisma.slaReminder.deleteMany();
  await prisma.assessmentScore.deleteMany();
  await prisma.revisionApproval.deleteMany();
  await prisma.revisionCycle.deleteMany();
  await prisma.eventExaminer.deleteMany();
  await prisma.academicEvent.deleteMany();
  await prisma.guidanceLog.deleteMany();
  await prisma.topicSubmission.deleteMany();
  await prisma.thesisProject.deleteMany();
  await prisma.siakadStudentRecord.deleteMany();
  await prisma.room.deleteMany();
  await prisma.workingCalendar.deleteMany();
  await prisma.user.deleteMany();
  await prisma.researchField.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);
  const now = new Date();

  // =========================================================================
  // SKENARIO 1: MASTER DATA (BIDANG MINAT, RUANGAN, KALENDER KERJA 1 TAHUN)
  // =========================================================================
  console.log("📦 1. Seeding Master Data (Fields, Rooms, Working Calendar)...");

  const kk = await prisma.researchField.create({
    data: {
      code: "KK",
      name: "Kecerdasan Komputasional (KK)",
      description: "Fokus pada machine learning, deep learning, computer vision, optimasi, dan kecerdasan buatan.",
    },
  });

  const tpl = await prisma.researchField.create({
    data: {
      code: "TPL",
      name: "Teknologi Perangkat Lunak (TPL)",
      description: "Fokus pada rekayasa perangkat lunak, arsitektur sistem, web, mobile, dan manajemen proyek TI.",
    },
  });

  const nlp = await prisma.researchField.create({
    data: {
      code: "NLP",
      name: "Komputasi Bahasa Alami (NLP)",
      description: "Fokus pada pemrosesan bahasa alami, text mining, analisis sentimen, dan model bahasa besar (LLM).",
    },
  });

  const stj = await prisma.researchField.create({
    data: {
      code: "STJ",
      name: "Sistem Terdistribusi dan Jaringan",
      description: "Fokus pada sistem terdistribusi, jaringan komputer, keamanan siber, IoT, dan komputasi awan.",
    },
  });

  const room1 = await prisma.room.create({
    data: { roomCode: "R-SIDANG-1", roomName: "Ruang Sidang Utama FT UTM", capacity: 20, isActive: true },
  });
  const room2 = await prisma.room.create({
    data: { roomCode: "R-SIDANG-2", roomName: "Ruang Seminar Jurusan Informatika", capacity: 15, isActive: true },
  });
  const room3 = await prisma.room.create({
    data: { roomCode: "LAB-RPL", roomName: "Laboratorium Rekayasa Perangkat Lunak", capacity: 30, isActive: true },
  });

  // Kalender Kerja 1 Tahun Penuh (2026)
  const calendarRows: { calendarDate: Date; isWorkingDay: boolean; holidayDescription: string | null }[] = [];
  const startOfYear = new Date(Date.UTC(2026, 0, 1));
  const endOfYear = new Date(Date.UTC(2026, 11, 31));

  // Libur Nasional Utama Indonesia 2026
  const nationalHolidays: Record<string, string> = {
    "2026-01-01": "Tahun Baru Masehi",
    "2026-02-17": "Tahun Baru Imlek 2577",
    "2026-03-20": "Hari Raya Nyepi",
    "2026-03-21": "Hari Raya Idul Fitri 1447 H",
    "2026-03-22": "Cuti Bersama Idul Fitri",
    "2026-05-01": "Hari Buruh Internasional",
    "2026-05-14": "Kenaikan Isa Almasih",
    "2026-05-31": "Hari Raya Waisak",
    "2026-06-01": "Hari Lahir Pancasila",
    "2026-08-17": "Hari Kemerdekaan RI Ke-81",
    "2026-12-25": "Hari Raya Natal",
  };

  const curr = new Date(startOfYear);
  while (curr <= endOfYear) {
    const day = curr.getUTCDay();
    const dateStr = curr.toISOString().split("T")[0];
    const isWknd = day === 0 || day === 6;
    const holidayName = nationalHolidays[dateStr] || null;

    calendarRows.push({
      calendarDate: new Date(curr),
      isWorkingDay: !isWknd && !holidayName,
      holidayDescription: holidayName || (isWknd ? "Akhir Pekan" : null),
    });

    curr.setUTCDate(curr.getUTCDate() + 1);
  }

  await prisma.workingCalendar.createMany({ data: calendarRows });
  console.log(`   ✓ Kalender kerja 365 hari berhasil dibuat.`);

  // =========================================================================
  // SKENARIO 2: AKUN SEMUA ROLE & VARIASI KUOTA DOSEN (SOLUSI P1)
  // =========================================================================
  console.log("👥 2. Seeding Users (Kaprodi, Kajur, Admin, & Lecturers)...");

  const kaprodi = await prisma.user.create({
    data: {
      identityNumber: "197805122003121001",
      fullName: "Dr. Rika Yunitarini, S.T., M.T.",
      email: "kaprodi.ti@trunojoyo.ac.id",
      phoneWhatsapp: "081234567801",
      passwordHash,
      role: "KAPRODI",
      researchFieldId: tpl.id,
      supervisionQuota: 10,
    },
  });

  const kajur = await prisma.user.create({
    data: {
      identityNumber: "197103151998021001",
      fullName: "Prof. Dr. Ir. Achmad Jauhari, S.T., M.Kom.",
      email: "kajur.informatika@trunojoyo.ac.id",
      phoneWhatsapp: "081234567802",
      passwordHash,
      role: "KAJUR",
      researchFieldId: stj.id,
      supervisionQuota: 10,
    },
  });

  const adminProdi = await prisma.user.create({
    data: {
      identityNumber: "198501012010121002",
      fullName: "Budi Santoso, S.Kom. (Admin SISRI)",
      email: "admin.sisri@trunojoyo.ac.id",
      phoneWhatsapp: "081234567803",
      passwordHash,
      role: "ADMIN_PRODI",
      supervisionQuota: 0,
    },
  });

  // 9 Dosen Lintas 4 Bidang Keahlian (Setiap bidang punya >= 2 dosen berkuota aktif agar selalu tersedia Calon Dospem 1 & 2!)
  // Bidang KK (Kecerdasan Komputasional): 1 kuota penuh (demo P1) + 2 kuota tersedia
  const dosenKkFull = await prisma.user.create({
    data: {
      identityNumber: "198001012005011001",
      fullName: "Drs. Bambang Hariyanto, M.Kom.",
      email: "bambang.kk@trunojoyo.ac.id",
      phoneWhatsapp: "081234567811",
      passwordHash,
      role: "DOSEN",
      researchFieldId: kk.id,
      supervisionQuota: 0, // KUOTA HABIS (Demo Solusi P1)
    },
  });

  const dosenKkOpen = await prisma.user.create({
    data: {
      identityNumber: "198202022006021002",
      fullName: "Dr. Eko Prasetyo, S.Kom., M.Kom.",
      email: "eko.kk@trunojoyo.ac.id",
      phoneWhatsapp: "081234567812",
      passwordHash,
      role: "DOSEN",
      researchFieldId: kk.id,
      supervisionQuota: 5,
    },
  });

  const dosenKkOpen2 = await prisma.user.create({
    data: {
      identityNumber: "198105102006041009",
      fullName: "Dr. Wahyudi Setiawan, S.Kom., M.Kom.",
      email: "wahyudi.kk@trunojoyo.ac.id",
      phoneWhatsapp: "081234567819",
      passwordHash,
      role: "DOSEN",
      researchFieldId: kk.id,
      supervisionQuota: 5,
    },
  });

  // Bidang TPL (Teknologi Perangkat Lunak): Dosen Wali Utama + Calon Dospem 2
  const dosenTpl1 = await prisma.user.create({
    data: {
      identityNumber: "197507102000031003",
      fullName: "Dr. Firman Arifin, S.Kom., M.T.",
      email: "firman.tpl@trunojoyo.ac.id",
      phoneWhatsapp: "081234567813",
      passwordHash,
      role: "DOSEN",
      researchFieldId: tpl.id,
      supervisionQuota: 8,
    },
  });

  const dosenTpl2 = await prisma.user.create({
    data: {
      identityNumber: "198308152008121004",
      fullName: "Gita Indah, S.Kom., M.Kom.",
      email: "gita.tpl@trunojoyo.ac.id",
      phoneWhatsapp: "081234567814",
      passwordHash,
      role: "DOSEN",
      researchFieldId: tpl.id,
      supervisionQuota: 6,
    },
  });

  // Bidang STJ (Sistem Terdistribusi dan Jaringan): 2 Dosen tersedia
  const dosenStj1 = await prisma.user.create({
    data: {
      identityNumber: "197904202005011005",
      fullName: "Hendra Susanto, S.T., M.Cs.",
      email: "hendra.stj@trunojoyo.ac.id",
      phoneWhatsapp: "081234567815",
      passwordHash,
      role: "DOSEN",
      researchFieldId: stj.id,
      supervisionQuota: 7,
    },
  });

  const dosenStj2 = await prisma.user.create({
    data: {
      identityNumber: "198603192012122008",
      fullName: "Dian Rahmawati, S.T., M.Kom.",
      email: "dian.stj@trunojoyo.ac.id",
      phoneWhatsapp: "081234567818",
      passwordHash,
      role: "DOSEN",
      researchFieldId: stj.id,
      supervisionQuota: 5,
    },
  });

  // Bidang NLP (Komputasi Bahasa Alami): 2 Dosen tersedia
  const dosenNlp1 = await prisma.user.create({
    data: {
      identityNumber: "198411252009122006",
      fullName: "Indah Lestari, S.Kom., M.Eng.",
      email: "indah.nlp@trunojoyo.ac.id",
      phoneWhatsapp: "081234567816",
      passwordHash,
      role: "DOSEN",
      researchFieldId: nlp.id,
      supervisionQuota: 4,
    },
  });

  const dosenNlp2 = await prisma.user.create({
    data: {
      identityNumber: "197608122002121007",
      fullName: "Dr. Arif Muntasa, S.Si., M.T.",
      email: "arif.nlp@trunojoyo.ac.id",
      phoneWhatsapp: "081234567817",
      passwordHash,
      role: "DOSEN",
      researchFieldId: nlp.id,
      supervisionQuota: 6,
    },
  });

  // Alias untuk konsistensi variabel di skenario bawah
  const dosenRpl1 = dosenTpl1;
  const dosenRpl2 = dosenTpl2;
  const dosenIoTOpen = dosenKkOpen;
  const dosenKbj = dosenStj1;
  const rpl = tpl;
  const iot = kk;
  const kbj = stj;
  const ml = nlp;

  // =========================================================================
  // SKENARIO 3: MAHASISWA A, B, C (VARIASI PRASYARAT SIAKAD & START EVENTS)
  // =========================================================================
  console.log("🎓 3. Seeding Students A, B, C (SIAKAD Prerequisite variations)...");

  // Mahasiswa A: REGULER LAYAK (128 SKS, MK Wajib Lulus, Ada Dosen Wali)
  const mhsA = await prisma.user.create({
    data: {
      identityNumber: "210411100001",
      fullName: "Ahmad Dani (Mhs Reguler Layak 128 SKS)",
      email: "210411100001@student.trunojoyo.ac.id",
      phoneWhatsapp: "085111110001",
      passwordHash,
      role: "MAHASISWA",
    },
  });
  await prisma.siakadStudentRecord.create({
    data: {
      studentId: mhsA.id,
      academicAdvisorId: dosenRpl1.id, // Dosen Wali otomatis jadi Dospem 1
      totalSksCompleted: 128,
      mandatoryCoursesPassed: true,
      isMbkmResearchCompleted: false,
      isThesisKrsTaken: true,
      activeSemesterCode: "2026/2027-GANJIL",
    },
  });

  // Mahasiswa B: TIDAK LAYAK (< 120 SKS) untuk demo penolakan otomatis
  const mhsB = await prisma.user.create({
    data: {
      identityNumber: "210411100002",
      fullName: "Bagus Pratama (Mhs Kurang SKS - 110 SKS)",
      email: "210411100002@student.trunojoyo.ac.id",
      phoneWhatsapp: "085111110002",
      passwordHash,
      role: "MAHASISWA",
    },
  });
  await prisma.siakadStudentRecord.create({
    data: {
      studentId: mhsB.id,
      academicAdvisorId: dosenRpl1.id,
      totalSksCompleted: 110, // KURANG DARI 120
      mandatoryCoursesPassed: false,
      isMbkmResearchCompleted: false,
      isThesisKrsTaken: false,
      activeSemesterCode: "2026/2027-GANJIL",
    },
  });

  // Mahasiswa C: JALUR MBKM RISET (Lolos lewat Start Event 2)
  const mhsC = await prisma.user.create({
    data: {
      identityNumber: "210411100003",
      fullName: "Citra Amelia (Mhs Jalur MBKM Riset)",
      email: "210411100003@student.trunojoyo.ac.id",
      phoneWhatsapp: "085111110003",
      passwordHash,
      role: "MAHASISWA",
    },
  });
  await prisma.siakadStudentRecord.create({
    data: {
      studentId: mhsC.id,
      academicAdvisorId: dosenRpl1.id,
      totalSksCompleted: 120,
      mandatoryCoursesPassed: true,
      isMbkmResearchCompleted: true,
      mbkmResearchTitle: "Sistem Monitoring Polusi Udara Berbasis Smart Sensor LoRaWAN",
      mbkmReportUrl: "/uploads/mbkm_report_citra.pdf",
      isThesisKrsTaken: true,
      activeSemesterCode: "2026/2027-GANJIL",
    },
  });

  // =========================================================================
  // SKENARIO 4: MAHASISWA D & E (SIAP SEMPRO & SIAP SIDANG PARALEL)
  // =========================================================================
  console.log("📝 4. Seeding Students D & E (Ready for Sempro & Ready for Defense)...");

  // Mahasiswa D: SIAP DAFTAR SEMPRO (Status GUIDANCE_PROPOSAL dengan 4 Log APPROVED)
  const mhsD = await prisma.user.create({
    data: {
      identityNumber: "210411100004",
      fullName: "Dimas Prayogo (Siap Daftar Sempro 4 Log ACC)",
      email: "210411100004@student.trunojoyo.ac.id",
      phoneWhatsapp: "085111110004",
      passwordHash,
      role: "MAHASISWA",
    },
  });
  await prisma.siakadStudentRecord.create({
    data: {
      studentId: mhsD.id,
      academicAdvisorId: dosenRpl1.id,
      totalSksCompleted: 130,
      mandatoryCoursesPassed: true,
      isThesisKrsTaken: true,
      activeSemesterCode: "2026/2027-GANJIL",
    },
  });

  const projectD = await prisma.thesisProject.create({
    data: {
      studentId: mhsD.id,
      entryPath: "REGULER",
      researchFieldId: rpl.id,
      currentTitle: "Arsitektur Microservices untuk Skalabilitas Sistem Informasi Skripsi",
      supervisor1Id: dosenRpl1.id,
      supervisor2Id: dosenRpl2.id,
      projectStatus: "GUIDANCE_PROPOSAL",
      firstTopicSubmittedAt: new Date(Date.now() - 30 * 86400000),
    },
  });

  // Riwayat Pengajuan Topik Siklus #1 (APPROVED) untuk Dimas Prayogo agar Riwayat Topik di P1 terisi!
  const dimasTopicSubDate = new Date(Date.now() - 30 * 86400000);
  const dimasTopicDecDate = new Date(Date.now() - 28 * 86400000);
  await prisma.topicSubmission.create({
    data: {
      thesisProjectId: projectD.id,
      submissionCycleNumber: 1,
      proposedTitle: projectD.currentTitle,
      proposedSupervisor1Id: dosenRpl1.id,
      proposedSupervisor2Id: dosenRpl2.id,
      draftProposalFileUrl: "/uploads/proposal_dimas_disetujui.pdf",
      isAutoFormatValid: true,
      submittedAt: dimasTopicSubDate,
      slaDeadlineAt: new Date(dimasTopicSubDate.getTime() + 3 * 86400000),
      sup1ValidationStatus: "APPROVED",
      sup1ValidatedAt: dimasTopicDecDate,
      sup2ValidationStatus: "APPROVED",
      sup2ValidatedAt: dimasTopicDecDate,
      kaprodiApprovalStatus: "NOT_REQUIRED",
      decidedAt: dimasTopicDecDate,
      finalDecisionStatus: "APPROVED",
    },
  });

  // 4 Log Bimbingan Fase PRE_SEMPRO Berstatus APPROVED (Syarat P3 Terpenuhi!)
  for (let i = 1; i <= 4; i++) {
    const subDate = new Date(Date.now() - (25 - i * 5) * 86400000);
    const accDate = new Date(subDate.getTime() + 86400000);
    await prisma.guidanceLog.create({
      data: {
        thesisProjectId: projectD.id,
        supervisorId: i % 2 === 1 ? dosenRpl1.id : dosenRpl2.id,
        guidancePhase: "PRE_SEMPRO",
        sessionNumber: i,
        guidanceDate: subDate,
        method: "OFFLINE",
        discussionSummary: `Bimbingan Sesi ke-${i}: Pembahasan metodologi dan evaluasi Bab ${i}.`,
        progressFileUrl: `/uploads/draf_dimas_sesi_${i}.pdf`,
        validationStatus: "APPROVED",
        submittedAt: subDate,
        slaDeadlineAt: new Date(subDate.getTime() + 2 * 86400000),
        firstDecisionAt: accDate,
        approvedAt: accDate,
        lecturerFeedback: "Sesuai dengan target, lanjutkan ke tahap berikutnya.",
      },
    });
  }

  // Mahasiswa E: SIAP DAFTAR SIDANG (Riset Selesai, Jeda > 2 Bulan, KRS Aktif)
  const mhsE = await prisma.user.create({
    data: {
      identityNumber: "210411100005",
      fullName: "Eka Saputri (Siap Daftar Sidang - Jeda 2 Bln & Riset ACC)",
      email: "210411100005@student.trunojoyo.ac.id",
      phoneWhatsapp: "085111110005",
      passwordHash,
      role: "MAHASISWA",
    },
  });
  await prisma.siakadStudentRecord.create({
    data: {
      studentId: mhsE.id,
      academicAdvisorId: dosenRpl1.id,
      totalSksCompleted: 134,
      mandatoryCoursesPassed: true,
      isThesisKrsTaken: true, // KRS AKTIF
      activeSemesterCode: "2026/2027-GANJIL",
    },
  });

  const semproExecutedDate = new Date(Date.now() - 75 * 86400000); // 75 hari lalu (> 2 bulan / 60 hari)
  const minDefenseDate = new Date(semproExecutedDate.getTime() + 60 * 86400000); // 15 hari lalu (Lolos jeda!)
  const maxResearchDate = new Date(semproExecutedDate.getTime() + 365 * 86400000); // Batas 2 semester

  const projectE = await prisma.thesisProject.create({
    data: {
      studentId: mhsE.id,
      entryPath: "REGULER",
      researchFieldId: iot.id,
      currentTitle: "Implementasi Edge AI pada Sensor Pertanian Presisi Menggunakan ESP32",
      supervisor1Id: dosenRpl1.id,
      supervisor2Id: dosenIoTOpen.id,
      projectStatus: "RESEARCH_IN_PROGRESS",
      firstTopicSubmittedAt: new Date(Date.now() - 120 * 86400000),
      researchStartedAt: semproExecutedDate,
      minDefenseEligibleDate: minDefenseDate,
      maxResearchDeadlineAt: maxResearchDate,
      researchValidatedBySup1At: new Date(Date.now() - 5 * 86400000), // RISET SUDAH DI-ACC DOSPEM 1
      researchValidatedBySup2At: new Date(Date.now() - 3 * 86400000), // RISET SUDAH DI-ACC DOSPEM 2
    },
  });

  // Riwayat Pengajuan Topik Siklus #1 (APPROVED) untuk Eka Saputri
  const ekaTopicSubDate = new Date(Date.now() - 120 * 86400000);
  const ekaTopicDecDate = new Date(Date.now() - 118 * 86400000);
  await prisma.topicSubmission.create({
    data: {
      thesisProjectId: projectE.id,
      submissionCycleNumber: 1,
      proposedTitle: projectE.currentTitle,
      proposedSupervisor1Id: dosenRpl1.id,
      proposedSupervisor2Id: dosenIoTOpen.id,
      draftProposalFileUrl: "/uploads/proposal_eka_disetujui.pdf",
      isAutoFormatValid: true,
      submittedAt: ekaTopicSubDate,
      slaDeadlineAt: new Date(ekaTopicSubDate.getTime() + 3 * 86400000),
      sup1ValidationStatus: "APPROVED",
      sup1ValidatedAt: ekaTopicDecDate,
      sup2ValidationStatus: "APPROVED",
      sup2ValidatedAt: ekaTopicDecDate,
      kaprodiApprovalStatus: "NOT_REQUIRED",
      decidedAt: ekaTopicDecDate,
      finalDecisionStatus: "APPROVED",
    },
  });

  // Catat riwayat event Sempro yang sudah sukses untuk Mahasiswa E
  await prisma.academicEvent.create({
    data: {
      thesisProjectId: projectE.id,
      eventType: "SEMPRO",
      attemptNumber: 1,
      manuscriptFileUrl: "/uploads/sempro_eka_final.pdf",
      verifyKrsAndPrereqStatus: true,
      prereqVerifiedAt: semproExecutedDate,
      sup1ApprovalStatus: "APPROVED",
      sup1ApprovedAt: semproExecutedDate,
      sup2ApprovalStatus: "APPROVED",
      sup2ApprovedAt: semproExecutedDate,
      kaprodiApprovalStatus: "APPROVED",
      kaprodiApprovedAt: semproExecutedDate,
      registeredAt: new Date(semproExecutedDate.getTime() - 7 * 86400000),
      readyToScheduleAt: new Date(semproExecutedDate.getTime() - 5 * 86400000),
      roomId: room1.id,
      scheduledStartAt: semproExecutedDate,
      scheduledEndAt: new Date(semproExecutedDate.getTime() + 7200000),
      actualExecutedAt: semproExecutedDate,
      eventResult: "LULUS_TANPA_REVISI",
      minutesOfEventNotes: "Proposal sangat baik, langsung lanjutkan riset implementasi.",
    },
  });

  // =========================================================================
  // SKENARIO 5: SIMULASI LEWAT SLA (NON-INTERRUPTING) & LEWAT 2 SEMESTER (P5)
  // =========================================================================
  console.log("⏰ 5. Seeding SLA Overdue & Expired 2 Semester Simulations...");

  // Mahasiswa F: Punya tugas PENDING yang melewati batas SLA
  const mhsF = await prisma.user.create({
    data: {
      identityNumber: "210411100006",
      fullName: "Farhan Maulana (Demo Lewat SLA 3 Hari)",
      email: "210411100006@student.trunojoyo.ac.id",
      phoneWhatsapp: "085111110006",
      passwordHash,
      role: "MAHASISWA",
    },
  });
  await prisma.siakadStudentRecord.create({
    data: {
      studentId: mhsF.id,
      academicAdvisorId: dosenRpl1.id,
      totalSksCompleted: 125,
      mandatoryCoursesPassed: true,
      isThesisKrsTaken: true,
      activeSemesterCode: "2026/2027-GANJIL",
    },
  });

  const projectF = await prisma.thesisProject.create({
    data: {
      studentId: mhsF.id,
      entryPath: "REGULER",
      researchFieldId: rpl.id,
      currentTitle: "Penerapan Arsitektur Domain-Driven Design pada SISRI To-Be",
      supervisor1Id: dosenRpl1.id,
      supervisor2Id: dosenRpl2.id,
      projectStatus: "TOPIC_SUBMISSION",
      firstTopicSubmittedAt: new Date(Date.now() - 5 * 86400000),
    },
  });

  // Topik yang telat divalidasi (submitted 5 hari lalu, deadline 2 hari lalu)
  await prisma.topicSubmission.create({
    data: {
      thesisProjectId: projectF.id,
      submissionCycleNumber: 1,
      proposedTitle: "Penerapan Arsitektur Domain-Driven Design pada SISRI To-Be",
      proposedSupervisor1Id: dosenRpl1.id,
      proposedSupervisor2Id: dosenRpl2.id,
      draftProposalFileUrl: "/uploads/proposal_farhan.pdf",
      isAutoFormatValid: true,
      submittedAt: new Date(Date.now() - 5 * 86400000),
      slaDeadlineAt: new Date(Date.now() - 2 * 86400000), // MELEWATI SLA!
      kaprodiApprovalStatus: "NOT_REQUIRED",
      finalDecisionStatus: "PENDING",
    },
  });

  // Mahasiswa G: Lewat Batas Maksimal 2 Semester (P5 Interrupting)
  const mhsG = await prisma.user.create({
    data: {
      identityNumber: "210411100007",
      fullName: "Gilang Ramadhan (Demo Expired 2 Semester)",
      email: "210411100007@student.trunojoyo.ac.id",
      phoneWhatsapp: "085111110007",
      passwordHash,
      role: "MAHASISWA",
    },
  });
  await prisma.siakadStudentRecord.create({
    data: {
      studentId: mhsG.id,
      academicAdvisorId: dosenRpl1.id,
      totalSksCompleted: 138,
      mandatoryCoursesPassed: true,
      isThesisKrsTaken: true,
      activeSemesterCode: "2026/2027-GANJIL",
    },
  });

  // Skripsi yang risetnya sudah melewati 370 hari (> 2 semester / 365 hari)
  // Di-seed sebagai RESEARCH_IN_PROGRESS dengan maxResearchDeadlineAt terlewati agar saat Admin menjalankan
  // simulasi SLA Timer, proyek ini otomatis berubah status menjadi EXPIRED_CHANGE_TOPIC secara live!
  const projectG = await prisma.thesisProject.create({
    data: {
      studentId: mhsG.id,
      entryPath: "REGULER",
      researchFieldId: kbj.id,
      currentTitle: "Analisis Forensik Digital Serangan Ransomware pada Container Docker",
      supervisor1Id: dosenRpl1.id,
      supervisor2Id: dosenKbj.id,
      projectStatus: "RESEARCH_IN_PROGRESS",
      firstTopicSubmittedAt: new Date(Date.now() - 400 * 86400000),
      researchStartedAt: new Date(Date.now() - 370 * 86400000),
      minDefenseEligibleDate: new Date(Date.now() - 310 * 86400000),
      maxResearchDeadlineAt: new Date(Date.now() - 5 * 86400000), // TELAH LEWAT 2 SEMESTER!
    },
  });

  const gilangTopicSubDate = new Date(Date.now() - 400 * 86400000);
  const gilangTopicDecDate = new Date(Date.now() - 398 * 86400000);
  await prisma.topicSubmission.create({
    data: {
      thesisProjectId: projectG.id,
      submissionCycleNumber: 1,
      proposedTitle: projectG.currentTitle,
      proposedSupervisor1Id: dosenRpl1.id,
      proposedSupervisor2Id: dosenKbj.id,
      draftProposalFileUrl: "/uploads/proposal_gilang_lama.pdf",
      isAutoFormatValid: true,
      submittedAt: gilangTopicSubDate,
      slaDeadlineAt: new Date(gilangTopicSubDate.getTime() + 3 * 86400000),
      sup1ValidationStatus: "APPROVED",
      sup1ValidatedAt: gilangTopicDecDate,
      sup2ValidationStatus: "APPROVED",
      sup2ValidatedAt: gilangTopicDecDate,
      kaprodiApprovalStatus: "NOT_REQUIRED",
      decidedAt: gilangTopicDecDate,
      finalDecisionStatus: "APPROVED",
    },
  });

  // =========================================================================
  // SKENARIO 6: 8 HISTORI MAHASISWA LULUS LENGKAP UNTUK DASHBOARD KPI K1–K10
  // =========================================================================
  console.log("📊 6. Seeding 8 Completed Theses for Instant KPI K1-K10 Analytics...");

  const historicalTheses = [
    { name: "Hafiz Ridwan", nim: "200411100011", field: rpl, daysK10: 122, topicCycle: 1, revSempro: 1, revSidang: 1, finalScore: 88.5, grade: "A" },
    { name: "Irfan Hakim", nim: "200411100012", field: iot, daysK10: 145, topicCycle: 2, revSempro: 2, revSidang: 1, finalScore: 82.0, grade: "B+" },
    { name: "Joko Susilo", nim: "200411100013", field: kbj, daysK10: 130, topicCycle: 1, revSempro: 1, revSidang: 2, finalScore: 85.0, grade: "A" },
    { name: "Kartika Sari", nim: "200411100014", field: ml, daysK10: 115, topicCycle: 1, revSempro: 1, revSidang: 1, finalScore: 91.0, grade: "A" },
    { name: "Lukman Hakim", nim: "200411100015", field: rpl, daysK10: 160, topicCycle: 2, revSempro: 2, revSidang: 2, finalScore: 78.5, grade: "B" },
    { name: "Maya Anggraini", nim: "200411100016", field: iot, daysK10: 128, topicCycle: 1, revSempro: 1, revSidang: 1, finalScore: 86.5, grade: "A" },
    { name: "Naufal Zaki", nim: "200411100017", field: ml, daysK10: 135, topicCycle: 1, revSempro: 2, revSidang: 1, finalScore: 84.0, grade: "B+" },
    { name: "Oki Setiawan", nim: "200411100018", field: kbj, daysK10: 140, topicCycle: 1, revSempro: 1, revSidang: 1, finalScore: 87.0, grade: "A" },
  ];

  for (let idx = 0; idx < historicalTheses.length; idx++) {
    const item = historicalTheses[idx];
    const userMhs = await prisma.user.create({
      data: {
        identityNumber: item.nim,
        fullName: `${item.name} (Alumni Lulus)`,
        email: `${item.nim}@student.trunojoyo.ac.id`,
        phoneWhatsapp: `0851111100${idx + 10}`,
        passwordHash,
        role: "MAHASISWA",
      },
    });

    const startTopic = new Date(Date.now() - (item.daysK10 + 30) * 86400000);
    const publishKhs = new Date(startTopic.getTime() + item.daysK10 * 86400000);
    const gradeEst = new Date(publishKhs.getTime() - 2 * 86400000);

    await prisma.siakadStudentRecord.create({
      data: {
        studentId: userMhs.id,
        academicAdvisorId: dosenRpl1.id,
        totalSksCompleted: 144,
        mandatoryCoursesPassed: true,
        isThesisKrsTaken: true,
        finalNumericScore: item.finalScore,
        finalLetterGrade: item.grade,
        gradeEstablishedAt: gradeEst, // K9 Start
        kajurSignedBy: kajur.id,
        khsPublishedAt: publishKhs, // K9 & K10 End
        activeSemesterCode: "2025/2026-GENAP",
      },
    });

    const proj = await prisma.thesisProject.create({
      data: {
        studentId: userMhs.id,
        entryPath: "REGULER",
        researchFieldId: item.field.id,
        currentTitle: `Penelitian Terapan ${item.field.name} Berkelanjutan - ${item.name}`,
        supervisor1Id: dosenRpl1.id,
        supervisor2Id: dosenRpl2.id,
        projectStatus: "COMPLETED_GRADED",
        firstTopicSubmittedAt: startTopic, // K10 Start
        researchStartedAt: new Date(startTopic.getTime() + 30 * 86400000),
        minDefenseEligibleDate: new Date(startTopic.getTime() + 90 * 86400000),
        maxResearchDeadlineAt: new Date(startTopic.getTime() + 395 * 86400000),
        researchValidatedBySup1At: new Date(gradeEst.getTime() - 30 * 86400000),
        researchValidatedBySup2At: new Date(gradeEst.getTime() - 30 * 86400000),
      },
    });

    // Topik Submissions (K1 & K3)
    const topicDecided = new Date(startTopic.getTime() + 2 * 86400000); // 2 hari kerja
    const firstTopicStatus = item.topicCycle === 1 ? "APPROVED" : "REJECTED";
    await prisma.topicSubmission.create({
      data: {
        thesisProjectId: proj.id,
        submissionCycleNumber: 1,
        proposedTitle: proj.currentTitle,
        proposedSupervisor1Id: dosenRpl1.id,
        proposedSupervisor2Id: dosenRpl2.id,
        draftProposalFileUrl: `/uploads/${item.nim}_proposal.pdf`,
        isAutoFormatValid: true,
        submittedAt: startTopic,
        slaDeadlineAt: new Date(startTopic.getTime() + 3 * 86400000),
        sup1ValidationStatus: firstTopicStatus,
        sup1ValidatedAt: topicDecided,
        sup2ValidationStatus: firstTopicStatus,
        sup2ValidatedAt: topicDecided,
        kaprodiApprovalStatus: "NOT_REQUIRED",
        decidedAt: topicDecided,
        finalDecisionStatus: firstTopicStatus,
      },
    });

    if (item.topicCycle === 2) {
      const topic2Start = new Date(topicDecided.getTime() + 86400000);
      const topic2Decided = new Date(topic2Start.getTime() + 2 * 86400000);
      await prisma.topicSubmission.create({
        data: {
          thesisProjectId: proj.id,
          submissionCycleNumber: 2,
          proposedTitle: `${proj.currentTitle} (Revisi)`,
          proposedSupervisor1Id: dosenRpl1.id,
          proposedSupervisor2Id: dosenRpl2.id,
          draftProposalFileUrl: `/uploads/${item.nim}_proposal_v2.pdf`,
          isAutoFormatValid: true,
          submittedAt: topic2Start,
          slaDeadlineAt: new Date(topic2Start.getTime() + 3 * 86400000),
          sup1ValidationStatus: "APPROVED",
          sup1ValidatedAt: topic2Decided,
          sup2ValidationStatus: "APPROVED",
          sup2ValidatedAt: topic2Decided,
          kaprodiApprovalStatus: "NOT_REQUIRED",
          decidedAt: topic2Decided,
          finalDecisionStatus: "APPROVED",
        },
      });
    }

    // Guidance Logs (K2)
    for (let logIdx = 1; logIdx <= 5; logIdx++) {
      const logSub = new Date(startTopic.getTime() + logIdx * 5 * 86400000);
      const logDec = new Date(logSub.getTime() + 86400000); // ~1 hari respon
      await prisma.guidanceLog.create({
        data: {
          thesisProjectId: proj.id,
          supervisorId: dosenRpl1.id,
          guidancePhase: logIdx <= 4 ? "PRE_SEMPRO" : "RESEARCH_AND_PRE_DEFENSE",
          sessionNumber: logIdx,
          guidanceDate: logSub,
          method: "OFFLINE",
          discussionSummary: `Log histori sesi ${logIdx} mahasiswa alumni.`,
          validationStatus: "APPROVED",
          submittedAt: logSub,
          slaDeadlineAt: new Date(logSub.getTime() + 2 * 86400000),
          firstDecisionAt: logDec,
          approvedAt: logDec,
        },
      });
    }

    // Academic Event: SEMPRO (K4)
    const semproReady = new Date(startTopic.getTime() + 25 * 86400000);
    const semproActual = new Date(semproReady.getTime() + 3 * 86400000); // 3 hari tunggu (K4)
    const semproEvent = await prisma.academicEvent.create({
      data: {
        thesisProjectId: proj.id,
        eventType: "SEMPRO",
        attemptNumber: 1,
        manuscriptFileUrl: `/uploads/${item.nim}_sempro.pdf`,
        verifyKrsAndPrereqStatus: true,
        prereqVerifiedAt: semproReady,
        sup1ApprovalStatus: "APPROVED",
        sup2ApprovalStatus: "APPROVED",
        kaprodiApprovalStatus: "APPROVED",
        registeredAt: new Date(semproReady.getTime() - 86400000),
        readyToScheduleAt: semproReady,
        roomId: room1.id,
        scheduledStartAt: semproActual,
        scheduledEndAt: new Date(semproActual.getTime() + 7200000),
        actualExecutedAt: semproActual,
        eventResult: "LULUS_BERSYARAT_REVISI",
      },
    });

    // Revision Cycles Sempro (K5 & K6)
    const revSempro1Sub = new Date(semproActual.getTime() + 86400000);
    const revSempro1Done = new Date(revSempro1Sub.getTime() + 2 * 86400000);
    await prisma.revisionCycle.create({
      data: {
        academicEventId: semproEvent.id,
        revisionStage: "SEMPRO",
        cycleNumber: 1,
        revisedFileUrl: `/uploads/${item.nim}_sempro_rev1.pdf`,
        submittedAt: revSempro1Sub,
        slaDeadlineAt: new Date(revSempro1Sub.getTime() + 3 * 86400000),
        cycleDecisionStatus: item.revSempro === 1 ? "APPROVED_COMPLETE" : "REJECTED_NEEDS_REWORK",
        cycleCompletedAt: revSempro1Done,
      },
    });

    if (item.revSempro === 2) {
      const revSempro2Sub = new Date(revSempro1Done.getTime() + 86400000);
      await prisma.revisionCycle.create({
        data: {
          academicEventId: semproEvent.id,
          revisionStage: "SEMPRO",
          cycleNumber: 2,
          revisedFileUrl: `/uploads/${item.nim}_sempro_rev2.pdf`,
          submittedAt: revSempro2Sub,
          slaDeadlineAt: new Date(revSempro2Sub.getTime() + 3 * 86400000),
          cycleDecisionStatus: "APPROVED_COMPLETE",
          cycleCompletedAt: new Date(revSempro2Sub.getTime() + 2 * 86400000),
        },
      });
    }

    // Academic Event: SIDANG (K7)
    const defenseReady = new Date(gradeEst.getTime() - 10 * 86400000);
    const defenseActual = new Date(defenseReady.getTime() + 4 * 86400000); // 4 hari tunggu (K7)
    const defenseEvent = await prisma.academicEvent.create({
      data: {
        thesisProjectId: proj.id,
        eventType: "SIDANG",
        attemptNumber: 1,
        manuscriptFileUrl: `/uploads/${item.nim}_naskah_final.pdf`,
        verifyKrsAndPrereqStatus: true,
        prereqVerifiedAt: defenseReady,
        sup1ApprovalStatus: "APPROVED",
        sup2ApprovalStatus: "APPROVED",
        kaprodiApprovalStatus: "APPROVED",
        registeredAt: new Date(defenseReady.getTime() - 86400000),
        readyToScheduleAt: defenseReady,
        roomId: room2.id,
        scheduledStartAt: defenseActual,
        scheduledEndAt: new Date(defenseActual.getTime() + 7200000),
        actualExecutedAt: defenseActual,
        eventResult: "LULUS_BERSYARAT_REVISI",
      },
    });

    // Revision Cycles Sidang (K8)
    const revDefenseSub = new Date(defenseActual.getTime() + 86400000);
    const revDefenseDone = new Date(revDefenseSub.getTime() + 2 * 86400000);
    await prisma.revisionCycle.create({
      data: {
        academicEventId: defenseEvent.id,
        revisionStage: "SIDANG",
        cycleNumber: 1,
        revisedFileUrl: `/uploads/${item.nim}_sidang_rev1.pdf`,
        submittedAt: revDefenseSub,
        slaDeadlineAt: new Date(revDefenseSub.getTime() + 3 * 86400000),
        cycleDecisionStatus: item.revSidang === 1 ? "APPROVED_COMPLETE" : "REJECTED_NEEDS_REWORK",
        cycleCompletedAt: revDefenseDone,
      },
    });
  }

  console.log("   ✓ 8 data histori skripsi lulus berhasil di-seed.");
  console.log("🎉 Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

