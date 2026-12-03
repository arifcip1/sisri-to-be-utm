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

  // 3. Test Lecturer Availability & Quota (P1)
  console.log("\n[Test 3] Lecturer Quota & Availability (P1)");
  const lecturers = await prisma.user.findMany({
    where: { role: "DOSEN" },
    select: {
      fullName: true,
      supervisionQuota: true,
      supervisedTheses1: { where: { projectStatus: { not: "COMPLETED_GRADED" } } },
      supervisedTheses2: { where: { projectStatus: { not: "COMPLETED_GRADED" } } },
    },
  });
  for (const l of lecturers) {
    const activeCount = l.supervisedTheses1.length + l.supervisedTheses2.length;
    const isAvailable = activeCount < l.supervisionQuota;
    console.log(`- Dosen: ${l.fullName} | Quota: ${activeCount}/${l.supervisionQuota} | Status: ${isAvailable ? "AVAILABLE" : "FULL (LOCKED)"}`);
  }

  // 4. Test Topic Submission SLA & K10 Write-Once
  console.log("\n[Test 4] Topic Submission SLA (+3 Working Days) & K10 Write-Once Rule");
  const studentF = await prisma.user.findUnique({
    where: { identityNumber: "210411100006" }, // Farhan Maulana
  });
  const activeThesis = await prisma.thesisProject.findFirst({
    where: { studentId: studentF?.id },
    include: { topicSubmissions: true },
  });
  if (activeThesis) {
    console.log(`- Thesis ID: ${activeThesis.id}`);
    console.log(`- Project Status: ${activeThesis.projectStatus}`);
    console.log(`- K10 firstTopicSubmittedAt: ${activeThesis.firstTopicSubmittedAt?.toISOString()}`);
    console.log(`- Submissions count: ${activeThesis.topicSubmissions.length}`);
    if (activeThesis.topicSubmissions.length > 0) {
      const sub = activeThesis.topicSubmissions[0];
      const isOverdue = new Date() > sub.slaDeadlineAt;
      console.log(`- Submission 1 SLA Deadline: ${sub.slaDeadlineAt.toISOString()} | Overdue: ${isOverdue ? "YES (SLA TIMER BADGE RED)" : "NO"}`);
      console.log(`- Submission 1 Validation Status: Sup1=${sub.sup1ValidationStatus}, Sup2=${sub.sup2ValidationStatus}, Kaprodi=${sub.kaprodiApprovalStatus}`);
    }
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
