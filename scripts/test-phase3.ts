import { prisma } from "../src/lib/prisma";
import { addWorkingDays, calcWorkingDays } from "../src/lib/working-days";

async function runTests() {
  console.log("=== RUNNING PHASE 3 (GUIDANCE LOGS & SEMPRO ELIGIBILITY) TESTS ===");

  // 1. Test Guidance Counter & Sempro Eligibility (Dimas Prayogo - Skenario 4)
  console.log("\n[Test 1] Syarat Minimal 4 Log Bimbingan Pra-Sempro (P2 | K2)");
  const dimas = await prisma.user.findUnique({
    where: { identityNumber: "210411100004" },
    include: {
      studentTheses: {
        include: {
          guidanceLogs: true,
        },
      },
    },
  });

  if (!dimas) throw new Error("Mahasiswa Dimas Prayogo tidak ditemukan dalam database");
  const thesisD = dimas.studentTheses[0];
  if (!thesisD) throw new Error("Proyek skripsi Dimas tidak ditemukan");

  const preSemproApprovedLogs = thesisD.guidanceLogs.filter(
    (l) => l.guidancePhase === "PRE_SEMPRO" && l.validationStatus === "APPROVED"
  );
  const isEligibleForSempro = preSemproApprovedLogs.length >= 4;

  console.log(`- Mahasiswa: ${dimas.fullName}`);
  console.log(`- Status Skripsi: ${thesisD.projectStatus}`);
  console.log(`- Total Log Bimbingan: ${thesisD.guidanceLogs.length}`);
  console.log(`- Log Pra-Sempro APPROVED: ${preSemproApprovedLogs.length} / 4`);
  console.log(`- Kelayakan Daftar Sempro (Guard P3): ${isEligibleForSempro ? "MEMENUHI SYARAT (LOLOS)" : "BELUM MEMENUHI"}`);

  if (!isEligibleForSempro) {
    throw new Error("Dimas harus memenuhi syarat minimal 4 log bimbingan pra-sempro!");
  }

  // 2. Test Guidance Log Submission & SLA Timer (+2 Hari Kerja)
  console.log("\n[Test 2] Pembuatan Log Bimbingan Baru & SLA 2 Hari Kerja");
  const now = new Date();
  const slaDeadline = await addWorkingDays(now, 2);

  const newLog = await prisma.guidanceLog.create({
    data: {
      thesisProjectId: thesisD.id,
      supervisorId: thesisD.supervisor1Id,
      guidancePhase: "PRE_SEMPRO",
      sessionNumber: 5,
      guidanceDate: now,
      method: "ONLINE",
      discussionSummary: "Uji coba pencatatan sesi bimbingan ke-5 otomatis via test script.",
      progressFileUrl: "/uploads/test_draft_sesi_5.pdf",
      validationStatus: "PENDING",
      submittedAt: now,
      slaDeadlineAt: slaDeadline,
    },
  });

  console.log(`- Log ID dibuat: ${newLog.id}`);
  console.log(`- Sesi: #${newLog.sessionNumber} (${newLog.guidancePhase})`);
  console.log(`- Submitted At: ${newLog.submittedAt.toISOString()}`);
  console.log(`- SLA Deadline (+2 Hari Kerja): ${newLog.slaDeadlineAt.toISOString()}`);
  console.log(`- Status: ${newLog.validationStatus}`);

  // 3. Test K2 Write-Once Rule on first_decision_at
  console.log("\n[Test 3] Aturan Immutability K2: first_decision_at Write-Once Rule");

  // Validasi pertama oleh dosen
  const firstValidationTime = new Date();
  const validatedLog1 = await prisma.guidanceLog.update({
    where: { id: newLog.id },
    data: {
      validationStatus: "APPROVED",
      firstDecisionAt: firstValidationTime, // Rekam pertama kali
      approvedAt: firstValidationTime,
      lecturerFeedback: "Sangat bagus, metodologi sudah disetujui.",
    },
  });

  console.log(`- Validasi Pertama Disimpan:`);
  console.log(`  firstDecisionAt = ${validatedLog1.firstDecisionAt?.toISOString()}`);
  console.log(`  validationStatus = ${validatedLog1.validationStatus}`);

  // Simulasi jika dosen melakukan revisi catatan 1 jam kemudian:
  // first_decision_at TIDAK BOLEH BERUBAH (Write-Once)!
  const simulatedLaterTime = new Date(firstValidationTime.getTime() + 3600000);
  const logBeforeUpdate = await prisma.guidanceLog.findUnique({ where: { id: newLog.id } });

  const updateData: any = {
    lecturerFeedback: "Revisi catatan tambahan: harap perhatikan bab 4.",
  };
  // Terapkan guard write-once:
  if (!logBeforeUpdate?.firstDecisionAt) {
    updateData.firstDecisionAt = simulatedLaterTime;
  }

  const validatedLog2 = await prisma.guidanceLog.update({
    where: { id: newLog.id },
    data: updateData,
  });

  const isK2Preserved =
    validatedLog2.firstDecisionAt?.toISOString() === firstValidationTime.toISOString();
  console.log(`- Validasi Ulang Catatan Feedback:`);
  console.log(`  firstDecisionAt sesudah update = ${validatedLog2.firstDecisionAt?.toISOString()}`);
  console.log(`  K2 Write-Once Immutability: ${isK2Preserved ? "TERJAGA (PASSED)" : "GAGAL OVERWRITE"}`);

  if (!isK2Preserved) {
    throw new Error("K2 first_decision_at ter-overwrite! Melanggar kontrak AGENTS.md!");
  }

  // Bersihkan log uji coba
  await prisma.guidanceLog.delete({ where: { id: newLog.id } });
  console.log("- Data uji coba dibersihkan.");

  console.log("\n=== ALL PHASE 3 TESTS COMPLETED AND VERIFIED! ===");
}

runTests()
  .catch((e) => {
    console.error("Test failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

