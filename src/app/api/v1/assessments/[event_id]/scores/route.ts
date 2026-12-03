import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/contextual-rbac";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * Konversi skor numerik 0-100 ke nilai huruf standar akademik
 */
function convertToLetterGrade(numericScore: number): string {
  if (numericScore >= 80) return "A";
  if (numericScore >= 75) return "B+";
  if (numericScore >= 70) return "B";
  if (numericScore >= 65) return "C+";
  if (numericScore >= 60) return "C";
  if (numericScore >= 55) return "D";
  return "E";
}

/**
 * GET /api/v1/assessments/{event_id}/scores
 * Mengambil daftar nilai komponen sidang yang sudah dimasukkan oleh dosen.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ event_id: string }> }
) {
  try {
    const { event_id: eventId } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    const event = await prisma.academicEvent.findUnique({
      where: { id: eventId },
      include: {
        thesisProject: {
          include: {
            student: { select: { id: true, fullName: true, identityNumber: true } },
            supervisor1: { select: { id: true, fullName: true } },
            supervisor2: { select: { id: true, fullName: true } },
          },
        },
        examiners: {
          include: {
            lecturer: { select: { id: true, fullName: true } },
          },
        },
        assessmentScores: {
          include: {
            evaluator: { select: { id: true, fullName: true, identityNumber: true } },
          },
        },
      },
    });

    if (!event) {
      return apiError({
        errorCode: "EVENT_NOT_FOUND",
        message: "Data sidang skripsi tidak ditemukan.",
        status: 404,
      });
    }

    const siakadRecord = await prisma.siakadStudentRecord.findUnique({
      where: { studentId: event.thesisProject.studentId },
    });

    const activeExaminers = event.examiners.filter(
      (ex) => ex.attendanceStatus !== "ABSENT_REPLACED"
    );

    const examinersProgress = activeExaminers.map((ex) => {
      const score = event.assessmentScores.find((s) => s.evaluatorId === ex.lecturerId);
      return {
        lecturer_id: ex.lecturerId,
        full_name: ex.lecturer.fullName,
        examiner_role: ex.examinerRole,
        has_scored: !!score,
        weighted_score: score?.weightedTotalScore ?? null,
        submitted_at: score?.submittedAt ?? null,
      };
    });

    const scoredExaminersCount = examinersProgress.filter((e) => e.has_scored).length;
    const allExaminersScored =
      activeExaminers.length > 0 && scoredExaminersCount >= activeExaminers.length;

    return apiSuccess("Data nilai sidang berhasil dimuat.", {
      data: {
        academic_event_id: event.id,
        event_type: event.eventType,
        student: event.thesisProject.student,
        scores: event.assessmentScores,
        examiners_progress: examinersProgress,
        required_examiners_count: activeExaminers.length,
        scored_examiners_count: scoredExaminersCount,
        all_examiners_scored: allExaminersScored,
        final_numeric_score: siakadRecord?.finalNumericScore ?? null,
        final_letter_grade: siakadRecord?.finalLetterGrade ?? null,
        grade_established_at: siakadRecord?.gradeEstablishedAt ?? null,
        khs_published_at: siakadRecord?.khsPublishedAt ?? null,
      },
    });
  } catch (err: any) {
    console.error("Error in GET /assessments/[event_id]/scores:", err);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: err.message || "Gagal memuat nilai sidang.",
      status: 500,
    });
  }
}

/**
 * POST /api/v1/assessments/{event_id}/scores
 * 23. Input nilai komponen sidang & kalkulasi otomatis nilai akhir (Rekam grade_established_at Awal K9)
 *
 * Rules (P8 | K9, K10):
 * - Evaluator menginput 4 komponen:
 *   1. presentation_score (Bobot 20%)
 *   2. mastery_score (Bobot 30%)
 *   3. methodology_and_result_score (Bobot 30%)
 *   4. writing_standard_score (Bobot 20%)
 * - Nilai tertimbang dihitung otomatis:
 *   weighted_total = 0.20 * presentation + 0.30 * mastery + 0.30 * methodology + 0.20 * writing
 * - Rata-rata dari seluruh evaluator disimpan ke siakad_student_records.
 * - Immutability K9: Rekam grade_established_at = NOW() HANYA JIKA grade_established_at masih NULL (Write-Once).
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ event_id: string }> }
) {
  try {
    const { event_id: eventId } = await params;
    const { user, errorResponse } = await getAuthenticatedUser(req);
    if (errorResponse || !user) return errorResponse!;

    if (user.role !== "DOSEN" && user.role !== "KAPRODI" && user.role !== "ADMIN_PRODI") {
      return apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: "Hanya Dosen Pembimbing, Penguji, atau Kaprodi yang dapat menginput nilai.",
        status: 403,
      });
    }

    const body = await req.json();
    const {
      presentation_score,
      mastery_score,
      methodology_and_result_score,
      writing_standard_score,
      evaluator_id,
      evaluator_type,
    } = body;

    // Validasi input numerik 0-100
    const scores = [
      Number(presentation_score),
      Number(mastery_score),
      Number(methodology_and_result_score),
      Number(writing_standard_score),
    ];

    for (const s of scores) {
      if (isNaN(s) || s < 0 || s > 100) {
        return apiError({
          errorCode: "VALIDATION_ERROR",
          message: "Seluruh komponen nilai harus berupa angka antara 0 hingga 100.",
          status: 400,
        });
      }
    }

    const event = await prisma.academicEvent.findUnique({
      where: { id: eventId },
      include: {
        thesisProject: true,
        examiners: true,
      },
    });

    if (!event) {
      return apiError({
        errorCode: "EVENT_NOT_FOUND",
        message: "Data sidang skripsi tidak ditemukan.",
        status: 404,
      });
    }

    const targetEvaluatorId = evaluator_id || user.id;

    // Tentukan peran evaluator
    let determinedType = evaluator_type;
    if (!determinedType) {
      if (event.thesisProject.supervisor1Id === targetEvaluatorId) {
        determinedType = "PEMBIMBING_1";
      } else if (event.thesisProject.supervisor2Id === targetEvaluatorId) {
        determinedType = "PEMBIMBING_2";
      } else {
        const examiner = event.examiners.find((e) => e.lecturerId === targetEvaluatorId);
        determinedType = examiner ? examiner.examinerRole : "ANGGOTA_PENGUJI";
      }
    }

    // Hitung bobot nilai individu
    // Presentasi: 20%, Penguasaan: 30%, Metodologi & Hasil: 30%, Tata Tulis: 20%
    const weightedTotal = Number(
      (
        0.2 * scores[0] +
        0.3 * scores[1] +
        0.3 * scores[2] +
        0.2 * scores[3]
      ).toFixed(2)
    );

    const now = new Date();

    const calculationResult = await prisma.$transaction(async (tx) => {
      // 1. Upsert assessment_score evaluator ini
      const existingScore = await tx.assessmentScore.findFirst({
        where: {
          academicEventId: eventId,
          evaluatorId: targetEvaluatorId,
        },
      });

      if (existingScore) {
        await tx.assessmentScore.update({
          where: { id: existingScore.id },
          data: {
            presentationScore: scores[0],
            masteryScore: scores[1],
            methodologyAndResultScore: scores[2],
            writingStandardScore: scores[3],
            weightedTotalScore: weightedTotal,
            evaluatorType: determinedType,
            submittedAt: now,
          },
        });
      } else {
        await tx.assessmentScore.create({
          data: {
            academicEventId: eventId,
            evaluatorId: targetEvaluatorId,
            evaluatorType: determinedType,
            presentationScore: scores[0],
            masteryScore: scores[1],
            methodologyAndResultScore: scores[2],
            writingStandardScore: scores[3],
            weightedTotalScore: weightedTotal,
            submittedAt: now,
          },
        });
      }

      // 2. Ambil seluruh skor yang telah dimasukkan untuk event ini
      const allScores = await tx.assessmentScore.findMany({
        where: { academicEventId: eventId },
      });

      const activeExaminers = event.examiners.filter(
        (ex) => ex.attendanceStatus !== "ABSENT_REPLACED"
      );
      const submittedEvaluatorIds = new Set(allScores.map((s) => s.evaluatorId));
      const scoredExaminersCount = activeExaminers.filter((ex) =>
        submittedEvaluatorIds.has(ex.lecturerId)
      ).length;
      const allExaminersScored =
        activeExaminers.length === 0
          ? allScores.length >= 2
          : scoredExaminersCount >= activeExaminers.length;

      const totalWeighted = allScores.reduce((acc, curr) => acc + curr.weightedTotalScore, 0);
      const averageNumericScore = Number((totalWeighted / allScores.length).toFixed(2));
      const letterGrade = convertToLetterGrade(averageNumericScore);

      // 3. Update SIAKAD Student Record
      const studentRecord = await tx.siakadStudentRecord.findUnique({
        where: { studentId: event.thesisProject.studentId },
      });

      // Write-Once Rule untuk K9 (grade_established_at): HANYA ditetapkan setelah SEMUA dosen penguji input nilai!
      const shouldSetGradeEstablished = allExaminersScored && !studentRecord?.gradeEstablishedAt;

      const updatedRecord = await tx.siakadStudentRecord.update({
        where: { studentId: event.thesisProject.studentId },
        data: {
          finalNumericScore: averageNumericScore,
          finalLetterGrade: letterGrade,
          ...(shouldSetGradeEstablished ? { gradeEstablishedAt: now } : {}),
        },
      });

      return {
        evaluatorScore: weightedTotal,
        averageNumericScore,
        letterGrade,
        gradeEstablishedAt: updatedRecord.gradeEstablishedAt,
        totalEvaluatorsSubmitted: allScores.length,
        requiredExaminersCount: activeExaminers.length,
        scoredExaminersCount,
        allExaminersScored,
      };
    });

    return apiSuccess(
      calculationResult.allExaminersScored
        ? "Seluruh dosen penguji telah menginput nilai! Nilai akhir ditetapkan dan siap disahkan oleh Ketua Jurusan."
        : `Nilai Anda berhasil disimpan (${calculationResult.scoredExaminersCount} dari ${calculationResult.requiredExaminersCount} penguji). Menunggu dosen penguji lainnya sebelum dapat disahkan Kajur.`,
      {
        data: {
          academic_event_id: eventId,
          evaluator_id: targetEvaluatorId,
          evaluator_type: determinedType,
          individual_weighted_score: calculationResult.evaluatorScore,
          final_numeric_score: calculationResult.averageNumericScore,
          final_letter_grade: calculationResult.letterGrade,
          grade_established_at: calculationResult.gradeEstablishedAt,
          evaluators_submitted_count: calculationResult.totalEvaluatorsSubmitted,
          required_examiners_count: calculationResult.requiredExaminersCount,
          scored_examiners_count: calculationResult.scoredExaminersCount,
          all_examiners_scored: calculationResult.allExaminersScored,
        },
      }
    );
  } catch (err: any) {
    console.error("Error in POST /assessments/[event_id]/scores:", err);
    return apiError({
      errorCode: "INTERNAL_ERROR",
      message: err.message || "Gagal menyimpan nilai komponen sidang.",
      status: 500,
    });
  }
}
