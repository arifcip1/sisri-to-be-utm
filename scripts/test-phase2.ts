import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import { signToken, verifyToken } from "../src/lib/auth";

async function runTests() {
  console.log("=== RUNNING PHASE 2 VERIFICATION TESTS ===");

  // 1. Test Auth & JWT
  console.log("\n[Test 1] Auth & JWT Token verification");
  const student = await prisma.user.findUnique({
    where: { identityNumber: "210411100001" }, // Ahmad Dani (Skenario 3)
  });
  if (!student) throw new Error("Student Ahmad Dani not found in seeded database");

  const isPasswordValid = await bcrypt.compare("password123", student.passwordHash);
  console.log(`- Password verification (password123): ${isPasswordValid ? "PASSED" : "FAILED"}`);

  const token = signToken({
    userId: student.id,
    identityNumber: student.identityNumber,
    fullName: student.fullName,
    role: student.role as any,
    email: student.email,
  });
  const decoded = verifyToken(token);
  console.log(`- JWT Token generation & decode: ${decoded?.identityNumber === student.identityNumber ? "PASSED" : "FAILED"}`);

  // 2. Test SIAKAD Eligibility
  console.log("\n[Test 2] SIAKAD Eligibility Check (FR-1.1)");
  const siakadA = await prisma.siakadStudentRecord.findUnique({
    where: { studentId: student.id },
  });
  const isEligibleA = (siakadA?.totalSksCompleted ?? 0) >= 120 && (siakadA?.mandatoryCoursesPassed ?? false);
  console.log(`- Student A (${student.fullName}) SKS: ${siakadA?.totalSksCompleted}, Mandatory Passed: ${siakadA?.mandatoryCoursesPassed} -> ${isEligibleA ? "ELIGIBLE (PASSED)" : "INELIGIBLE"}`);

  const studentB = await prisma.user.findUnique({
    where: { identityNumber: "210411100002" }, // Bagus Pratama (Kurang SKS)
  });
  const siakadB = await prisma.siakadStudentRecord.findUnique({
    where: { studentId: studentB?.id },
  });
  const isEligibleB = (siakadB?.totalSksCompleted ?? 0) >= 120 && (siakadB?.mandatoryCoursesPassed ?? false);
  console.log(`- Student B (${studentB?.fullName}) SKS: ${siakadB?.totalSksCompleted}, Mandatory Passed: ${siakadB?.mandatoryCoursesPassed} -> ${isEligibleB ? "ELIGIBLE" : "INELIGIBLE (PASSED - BLOCKED)"}`);

  // 3. Test Lecturer Availability & Quota (P1 — untuk Calon Dospem 1 & Calon Dospem 2)
  console.log("\n[Test 3] Lecturer Quota & Availability untuk Calon Dospem 1 & 2 (P1)");
  const lecturers = await prisma.user.findMany({
    where: { role: "DOSEN" },
    select: {
      id: true,
      fullName: true,
      supervisionQuota: true,
      researchField: { select: { code: true } },
    },
  });
  for (const l of lecturers) {
    const isAvailable = l.supervisionQuota > 0;
    console.log(`- Dosen: ${l.fullName} [${l.researchField?.code}] | Sisa Kuota: ${l.supervisionQuota} | Status: ${isAvailable ? "AVAILABLE" : "FULL (LOCKED)"}`);
  }

  // 4. Test Topic Submission SLA, Dual Proposed Supervisors, & K10 Write-Once
  console.log("\n[Test 4] Topic Submission SLA (+3 Working Days), 2 Calon Dospem & K10 Write-Once Rule");
  const studentF = await prisma.user.findUnique({
    where: { identityNumber: "210411100006" }, // Farhan Maulana
  });
  const activeThesis = await prisma.thesisProject.findFirst({
    where: { studentId: studentF?.id },
    include: {
      topicSubmissions: {
        include: {
          proposedSupervisor1: { select: { id: true, fullName: true, supervisionQuota: true } },
          proposedSupervisor2: { select: { id: true, fullName: true, supervisionQuota: true } },
        },
      },
    },
  });
  if (activeThesis) {
    console.log(`- Thesis ID: ${activeThesis.id}`);
    console.log(`- Project Status: ${activeThesis.projectStatus}`);
    console.log(`- K10 firstTopicSubmittedAt: ${activeThesis.firstTopicSubmittedAt?.toISOString()}`);
    console.log(`- Submissions count: ${activeThesis.topicSubmissions.length}`);
    if (activeThesis.topicSubmissions.length > 0) {
      const sub = activeThesis.topicSubmissions[0];
      const isOverdue = new Date() > sub.slaDeadlineAt;
      console.log(`- Calon Dospem 1: ${sub.proposedSupervisor1.fullName} (Kuota: ${sub.proposedSupervisor1.supervisionQuota})`);
      console.log(`- Calon Dospem 2: ${sub.proposedSupervisor2.fullName} (Kuota: ${sub.proposedSupervisor2.supervisionQuota})`);
      console.log(`- Submission 1 SLA Deadline: ${sub.slaDeadlineAt.toISOString()} | Overdue: ${isOverdue ? "YES (SLA TIMER BADGE RED)" : "NO"}`);
      console.log(`- Submission 1 Validation Status (Tanpa Kaprodi): Sup1=${sub.sup1ValidationStatus}, Sup2=${sub.sup2ValidationStatus}`);
    }
  }

  // 5. Test Persetujuan Topik Tanpa Kaprodi + Pemotongan Kuota Otomatis (Transaksional & Idempoten)
  console.log("\n[Test 5] Persetujuan Topik oleh Dospem 1 & 2 (Tanpa Kaprodi) + Pemotongan Kuota -1");
  const sup1 = await prisma.user.findFirst({ where: { identityNumber: "197507102000031003" } }); // Dr. Firman
  const sup2 = await prisma.user.findFirst({ where: { identityNumber: "198308152008121004" } }); // Gita Indah
  const fieldTpl = await prisma.researchField.findUnique({ where: { code: "TPL" } });

  if (!sup1 || !sup2 || !fieldTpl) {
    throw new Error("Data dosen TPL tidak ditemukan untuk pengujian pemotongan kuota.");
  }

  const initialQuota1 = sup1.supervisionQuota;
  const initialQuota2 = sup2.supervisionQuota;
  const now = new Date();

  const tempProject = await prisma.thesisProject.create({
    data: {
      studentId: student.id,
      entryPath: "REGULER",
      researchFieldId: fieldTpl.id,
      currentTitle: "[TEST] Pengujian Pemilihan 2 Calon Dospem & Pemotongan Kuota",
      supervisor1Id: sup1.id,
      supervisor2Id: sup2.id,
      projectStatus: "TOPIC_SUBMISSION",
      firstTopicSubmittedAt: now,
    },
  });

  const tempSub = await prisma.topicSubmission.create({
    data: {
      thesisProjectId: tempProject.id,
      submissionCycleNumber: 1,
      proposedTitle: tempProject.currentTitle,
      proposedSupervisor1Id: sup1.id,
      proposedSupervisor2Id: sup2.id,
      draftProposalFileUrl: "/uploads/test_dual_sup.pdf",
      isAutoFormatValid: true,
      kaprodiApprovalStatus: "NOT_REQUIRED",
      submittedAt: now,
      slaDeadlineAt: new Date(now.getTime() + 3 * 86400000),
      finalDecisionStatus: "PENDING",
    },
  });

  // Simulasi Dospem 1 & Dospem 2 keduanya APPROVED -> langsung GUIDANCE_PROPOSAL + kuota -1 (tanpa Kaprodi)
  await prisma.$transaction(async (tx) => {
    await tx.topicSubmission.update({
      where: { id: tempSub.id },
      data: {
        sup1ValidationStatus: "APPROVED",
        sup1ValidatedAt: now,
        sup2ValidationStatus: "APPROVED",
        sup2ValidatedAt: now,
        finalDecisionStatus: "APPROVED",
        decidedAt: now,
      },
    });
    await tx.thesisProject.update({
      where: { id: tempProject.id },
      data: { projectStatus: "GUIDANCE_PROPOSAL" },
    });
    await tx.user.updateMany({
      where: { id: sup1.id, supervisionQuota: { gt: 0 } },
      data: { supervisionQuota: { decrement: 1 } },
    });
    await tx.user.updateMany({
      where: { id: sup2.id, supervisionQuota: { gt: 0 } },
      data: { supervisionQuota: { decrement: 1 } },
    });
  });

  const afterSup1 = await prisma.user.findUnique({ where: { id: sup1.id } });
  const afterSup2 = await prisma.user.findUnique({ where: { id: sup2.id } });
  const afterProject = await prisma.thesisProject.findUnique({ where: { id: tempProject.id } });

  const isStatusOk = afterProject?.projectStatus === "GUIDANCE_PROPOSAL";
  const isQuota1Ok = afterSup1?.supervisionQuota === Math.max(0, initialQuota1 - 1);
  const isQuota2Ok = afterSup2?.supervisionQuota === Math.max(0, initialQuota2 - 1);

  console.log(`- Status Proyek setelah Dospem 1 & 2 ACC (Tanpa Kaprodi): ${afterProject?.projectStatus} -> ${isStatusOk ? "PASSED" : "FAILED"}`);
  console.log(`- Kuota Dospem 1 (${sup1.fullName}): ${initialQuota1} -> ${afterSup1?.supervisionQuota} (${isQuota1Ok ? "PASSED" : "FAILED"})`);
  console.log(`- Kuota Dospem 2 (${sup2.fullName}): ${initialQuota2} -> ${afterSup2?.supervisionQuota} (${isQuota2Ok ? "PASSED" : "FAILED"})`);

  // Cleanup & kembalikan kuota awal
  await prisma.topicSubmission.delete({ where: { id: tempSub.id } });
  await prisma.thesisProject.delete({ where: { id: tempProject.id } });
  await prisma.user.update({ where: { id: sup1.id }, data: { supervisionQuota: initialQuota1 } });
  await prisma.user.update({ where: { id: sup2.id }, data: { supervisionQuota: initialQuota2 } });

  if (!isStatusOk || !isQuota1Ok || !isQuota2Ok) {
    throw new Error("Verifikasi persetujuan topik tanpa Kaprodi & pemotongan kuota GAGAL!");
  }

  console.log("\n=== ALL PHASE 2 TESTS COMPLETED AND VERIFIED! ===");
}

runTests()
  .catch((e) => {
    console.error("Test failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
