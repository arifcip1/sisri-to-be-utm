import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import os from "os";
import { prisma } from "@/lib/prisma";
import { generateSisriPreviewPdf } from "@/lib/pdf-generator";

/**
 * GET /uploads/[...path]
 * Melayani berkas PDF yang diunggah maupun berkas demo pada lingkungan lokal & serverless (Netlify).
 * Urutan resolusi:
 * 1. Disk lokal (`public/uploads/...`)
 * 2. Temp serverless (`/tmp/sisri-uploads/...`)
 * 3. Konten PDF asli tersimpan di PostgreSQL (`TopicSubmission.supportingDocsUrl`)
 * 4. Generator PDF pratinjau resmi dari metadata database (tidak pernah 404)
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await params;
    if (!segments || segments.length === 0) {
      return new NextResponse("File tidak ditemukan", { status: 404 });
    }

    // Proteksi path traversal
    for (const seg of segments) {
      if (!seg || seg === "." || seg === ".." || seg.includes("\\") || seg.includes("/")) {
        return new NextResponse("Invalid path", { status: 400 });
      }
    }

    const fileName = segments[segments.length - 1];
    const fileUrl = `/uploads/${segments.join("/")}`;

    const pdfHeaders = {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${fileName.replace(/"/g, "")}"`,
      "Cache-Control": "public, max-age=60",
    };

    // 1. Cek file fisik di public/uploads (lingkungan lokal)
    const publicRoot = path.resolve(process.cwd(), "public", "uploads");
    const publicTarget = path.resolve(publicRoot, ...segments);
    if (publicTarget.startsWith(publicRoot)) {
      try {
        const bytes = await readFile(publicTarget);
        return new NextResponse(new Uint8Array(bytes), { status: 200, headers: pdfHeaders });
      } catch {
        // lanjut cek sumber berikutnya
      }
    }

    // 2. Cek file fisik di /tmp/sisri-uploads (warm serverless container)
    const tmpRoot = path.resolve(os.tmpdir(), "sisri-uploads");
    const tmpTarget = path.resolve(tmpRoot, ...segments);
    if (tmpTarget.startsWith(tmpRoot)) {
      try {
        const bytes = await readFile(tmpTarget);
        return new NextResponse(new Uint8Array(bytes), { status: 200, headers: pdfHeaders });
      } catch {
        // lanjut cek database
      }
    }

    // 3. Cek TopicSubmission (berkas proposal pengajuan topik)
    const topicSub = await prisma.topicSubmission.findFirst({
      where: { draftProposalFileUrl: fileUrl },
      include: {
        proposedSupervisor1: { select: { fullName: true } },
        proposedSupervisor2: { select: { fullName: true } },
        thesisProject: {
          include: {
            student: { select: { fullName: true, identityNumber: true } },
            researchField: { select: { name: true } },
            supervisor1: { select: { fullName: true } },
            supervisor2: { select: { fullName: true } },
          },
        },
      },
    });

    if (topicSub) {
      // Jika konten PDF asli tersimpan (base64) di supportingDocsUrl, kirim file asli 100% utuh!
      if (topicSub.supportingDocsUrl) {
        try {
          const parsed = JSON.parse(topicSub.supportingDocsUrl);
          if (parsed?.pdf_base64 && typeof parsed.pdf_base64 === "string") {
            const rawPdf = Buffer.from(parsed.pdf_base64, "base64");
            return new NextResponse(new Uint8Array(rawPdf), { status: 200, headers: pdfHeaders });
          }
        } catch {
          // fallback ke pratinjau PDF di bawah
        }
      }

      const previewPdf = generateSisriPreviewPdf({
        docType: `Draf Proposal Skripsi (Siklus #${topicSub.submissionCycleNumber})`,
        fileName,
        studentName: topicSub.thesisProject.student.fullName,
        studentNim: topicSub.thesisProject.student.identityNumber,
        title: topicSub.proposedTitle,
        researchField: topicSub.thesisProject.researchField?.name,
        supervisor1: topicSub.proposedSupervisor1?.fullName || topicSub.thesisProject.supervisor1?.fullName,
        supervisor2: topicSub.proposedSupervisor2?.fullName || topicSub.thesisProject.supervisor2?.fullName,
        status: `${topicSub.finalDecisionStatus} (Dospem 1: ${topicSub.sup1ValidationStatus}, Dospem 2: ${topicSub.sup2ValidationStatus})`,
        dateLabel: topicSub.submittedAt.toLocaleString("id-ID"),
      });
      return new NextResponse(new Uint8Array(previewPdf), { status: 200, headers: pdfHeaders });
    }

    // 4. Cek GuidanceLog (berkas progres bimbingan)
    const guidanceLog = await prisma.guidanceLog.findFirst({
      where: { progressFileUrl: fileUrl },
      include: {
        supervisor: { select: { fullName: true } },
        thesisProject: {
          include: {
            student: { select: { fullName: true, identityNumber: true } },
            researchField: { select: { name: true } },
          },
        },
      },
    });

    if (guidanceLog) {
      const previewPdf = generateSisriPreviewPdf({
        docType: `Berkas Progres Bimbingan Sesi #${guidanceLog.sessionNumber}`,
        fileName,
        studentName: guidanceLog.thesisProject.student.fullName,
        studentNim: guidanceLog.thesisProject.student.identityNumber,
        title: guidanceLog.thesisProject.currentTitle,
        researchField: guidanceLog.thesisProject.researchField?.name,
        supervisor1: guidanceLog.supervisor.fullName,
        status: guidanceLog.validationStatus,
        dateLabel: guidanceLog.submittedAt.toLocaleString("id-ID"),
        notes: guidanceLog.discussionSummary,
      });
      return new NextResponse(new Uint8Array(previewPdf), { status: 200, headers: pdfHeaders });
    }

    // 5. Cek AcademicEvent (naskah Sempro / Sidang)
    const academicEvent = await prisma.academicEvent.findFirst({
      where: { manuscriptFileUrl: fileUrl },
      include: {
        thesisProject: {
          include: {
            student: { select: { fullName: true, identityNumber: true } },
            researchField: { select: { name: true } },
            supervisor1: { select: { fullName: true } },
            supervisor2: { select: { fullName: true } },
          },
        },
      },
    });

    if (academicEvent) {
      const previewPdf = generateSisriPreviewPdf({
        docType:
          academicEvent.eventType === "SEMPRO"
            ? `Naskah Seminar Proposal (Percobaan #${academicEvent.attemptNumber})`
            : `Naskah Sidang Skripsi (Percobaan #${academicEvent.attemptNumber})`,
        fileName,
        studentName: academicEvent.thesisProject.student.fullName,
        studentNim: academicEvent.thesisProject.student.identityNumber,
        title: academicEvent.thesisProject.currentTitle,
        researchField: academicEvent.thesisProject.researchField?.name,
        supervisor1: academicEvent.thesisProject.supervisor1?.fullName,
        supervisor2: academicEvent.thesisProject.supervisor2?.fullName,
        status: academicEvent.eventResult,
        dateLabel: academicEvent.registeredAt.toLocaleString("id-ID"),
      });
      return new NextResponse(new Uint8Array(previewPdf), { status: 200, headers: pdfHeaders });
    }

    // 6. Cek RevisionCycle (naskah revisi Sempro / Sidang)
    const revCycle = await prisma.revisionCycle.findFirst({
      where: { revisedFileUrl: fileUrl },
      include: {
        academicEvent: {
          include: {
            thesisProject: {
              include: {
                student: { select: { fullName: true, identityNumber: true } },
                researchField: { select: { name: true } },
                supervisor1: { select: { fullName: true } },
                supervisor2: { select: { fullName: true } },
              },
            },
          },
        },
      },
    });

    if (revCycle) {
      const previewPdf = generateSisriPreviewPdf({
        docType: `Naskah Revisi ${revCycle.revisionStage} (Siklus #${revCycle.cycleNumber})`,
        fileName,
        studentName: revCycle.academicEvent.thesisProject.student.fullName,
        studentNim: revCycle.academicEvent.thesisProject.student.identityNumber,
        title: revCycle.academicEvent.thesisProject.currentTitle,
        researchField: revCycle.academicEvent.thesisProject.researchField?.name,
        supervisor1: revCycle.academicEvent.thesisProject.supervisor1?.fullName,
        supervisor2: revCycle.academicEvent.thesisProject.supervisor2?.fullName,
        status: revCycle.cycleDecisionStatus,
        dateLabel: revCycle.submittedAt.toLocaleString("id-ID"),
        notes: revCycle.studentChangeLog || undefined,
      });
      return new NextResponse(new Uint8Array(previewPdf), { status: 200, headers: pdfHeaders });
    }

    // 7. Fallback untuk berkas MBKM atau simulasi lainnya agar tidak pernah 404
    const fallbackPdf = generateSisriPreviewPdf({
      docType: "Dokumen Akademik Skripsi (SISRI To-Be)",
      fileName,
      status: "Terverifikasi Format PDF",
      dateLabel: new Date().toLocaleString("id-ID"),
    });
    return new NextResponse(new Uint8Array(fallbackPdf), { status: 200, headers: pdfHeaders });
  } catch (err) {
    console.error("Error serving uploaded PDF:", err);
    return new NextResponse("Gagal memuat berkas PDF.", { status: 500 });
  }
}
