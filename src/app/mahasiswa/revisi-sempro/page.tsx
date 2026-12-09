"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  ShieldAlert,
  Loader2,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import { formatApprovalStatus, formatEventResult, formatProjectStatus } from "@/lib/status-labels";

export default function SemproRevisionPage() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [project, setProject] = useState<any>(null);
  const [semproEvent, setSemproEvent] = useState<any>(null);
  const [revisionCycles, setRevisionCycles] = useState<any[]>([]);
  const [changeLog, setChangeLog] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchData = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const token = localStorage.getItem("sisri_token");
      const userStr = localStorage.getItem("sisri_user");
      if (!userStr) return;
      const user = JSON.parse(userStr);

      // 1. Fetch active thesis project
      const projRes = await fetch(`/api/v1/topics/submissions`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const projData = await projRes.json();
      const currentProj = projData.data?.projects?.find(
        (p: any) => p.studentId === user.id
      );

      if (currentProj) {
        setProject(currentProj);

        // 2. Fetch events for this project
        const eventsRes = await fetch(`/api/v1/events?project_id=${currentProj.id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const eventsData = await eventsRes.json();
        const sempro = eventsData.data?.events?.find((e: any) => e.eventType === "SEMPRO");
        setSemproEvent(sempro);

        if (sempro) {
          // 3. Fetch revision cycles
          const revRes = await fetch(`/api/v1/revisions?academic_event_id=${sempro.id}&stage=SEMPRO`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          const revData = await revRes.json();
          setRevisionCycles(revData.data?.revisions || []);
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Gagal memuat informasi siklus revisi Sempro.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!semproEvent) return;

    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const token = localStorage.getItem("sisri_token");
      const res = await fetch("/api/v1/revisions/sempro/upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          academic_event_id: semproEvent.id,
          student_change_log: changeLog,
          revised_file: fileUrl || `/uploads/revisions/sempro/revisi-sempro-${Date.now()}.pdf`,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Gagal mengunggah berkas revisi Sempro.");
      }

      setSuccessMsg("Paket revisi Seminar Proposal berhasil diunggah! Timer SLA 3 hari kerja telah aktif.");
      setChangeLog("");
      setFileUrl("");
      await fetchData();
    } catch (err: any) {
      setErrorMsg(err.message || "Terjadi kesalahan sistem saat mengunggah revisi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#5110f4]" />
        <p className="text-sm text-slate-500 font-medium">Memuat berkas siklus revisi Sempro...</p>
      </div>
    );
  }

  const isApproved =
    project?.projectStatus === "RESEARCH_IN_PROGRESS" ||
    semproEvent?.eventResult === "LULUS_TANPA_REVISI" ||
    revisionCycles.some((c) => c.cycleDecisionStatus === "APPROVED_COMPLETE");

  return (
    <div className="space-y-6">
      {/* Header Ringkas */}
      <div className="border-b border-[#e4dcf5] pb-4">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
          Revisi Seminar Proposal
        </h1>
        <p className="text-xs text-[#52456b] mt-1">
          Unggah naskah perbaikan proposal dan pantau persetujuan dari setiap Dewan Penguji (batas validasi 3 hari kerja).
        </p>
      </div>

      {/* Alert Banner jika sudah disetujui penuh */}
      {isApproved && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-sm text-emerald-900">
                Seminar Proposal Telah Dinyatakan LULUS & Revisi Disetujui!
              </h4>
              <p className="text-xs text-emerald-700 mt-0.5">
                Status skripsi Anda telah bertransisi ke <strong>Masa Penelitian</strong>. Masa penelitian 2 semester dan jeda minimal sidang 2 bulan telah dimulai.
              </p>
            </div>
          </div>
          <Link
            href="/mahasiswa/riset-monitoring"
            className="shrink-0 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-1.5 transition-colors shadow-xs"
          >
            Buka Monitoring Riset
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Main Grid: Upload Form & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Form Unggah Revisi (jika belum disetujui) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Formulir Pengajuan Paket Revisi Satu Pintu
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Unggah draf proposal yang telah diperbaiki sesuai berita acara penguji.
                </p>
              </div>
              <div className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                TIMER-03: SLA 3 Hari Kerja
              </div>
            </div>

            {errorMsg && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2 text-xs font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl flex items-center gap-2 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Info Project */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Status Skripsi Saat Ini:</span>
                <span className="font-bold text-[#5110f4] bg-[#f8f5ff] px-2 py-0.5 rounded-md border border-[#5110f4]/25">
                  {formatProjectStatus(project?.projectStatus)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Hasil Keputusan Sempro:</span>
                <span className="font-bold text-slate-800">
                  {semproEvent?.eventResult ? formatEventResult(semproEvent.eventResult) : "Belum Melaksanakan Ujian"}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <span className="text-slate-500 font-medium block">Judul Proposal:</span>
                <span className="font-semibold text-slate-800 block mt-0.5 italic">
                  "{project?.currentTitle || "-"}"
                </span>
              </div>
            </div>

            {/* Catatan Berita Acara dari Dewan Penguji Sempro */}
            {semproEvent && semproEvent.eventResult && semproEvent.eventResult !== "PENDING" && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-amber-950">
                  <MessageSquare className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Catatan Revisi Berita Acara Dewan Penguji:</span>
                </div>
                <p className="text-amber-900 whitespace-pre-line leading-relaxed bg-white/80 p-3 rounded-lg border border-amber-200/80">
                  {semproEvent.minutesOfEventNotes?.trim()
                    ? semproEvent.minutesOfEventNotes
                    : "Tidak ada catatan tambahan dari Dewan Penguji pada berita acara."}
                </p>
              </div>
            )}

            {/* Upload Form */}
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                  Matriks Perubahan / Catatan Perbaikan (Student Change Log)
                </label>
                <textarea
                  rows={4}
                  required
                  value={changeLog}
                  onChange={(e) => setChangeLog(e.target.value)}
                  placeholder="Jelaskan secara detail perbaikan yang dilakukan untuk setiap poin catatan penguji pada berita acara..."
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5110f4] text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                  Link / Berkas Naskah Revisi Terformat (PDF Maks. 15 MB)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={fileUrl}
                    onChange={(e) => setFileUrl(e.target.value)}
                    placeholder="Contoh: /uploads/revisi_sempro_210411100001.pdf"
                    className="flex-1 px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5110f4] text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setFileUrl(`/uploads/revisi_sempro_${Date.now()}.pdf`)}
                    className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                  >
                    Simulasi File
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || isApproved}
                className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all ${
                  isApproved
                    ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                    : "bg-[#5110f4] hover:bg-[#4209cf] text-white shadow-blue-500/20 hover:shadow-md"
                }`}
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UploadCloud className="w-4 h-4" />
                )}
                {isApproved ? "Revisi Sudah Disetujui Lengkap" : "Kirim Paket Revisi Sekarang"}
              </button>
            </form>
          </div>
        </div>

        {/* Kolom Kanan: Riwayat Siklus Revisi & Evaluasi Penguji */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Riwayat Siklus Revisi Proposal</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Evaluasi K5 (Siklus #1) & K6 (Rata-rata siklus)
                </p>
              </div>
              <button
                type="button"
                onClick={fetchData}
                className="p-1.5 text-slate-400 hover:text-[#5110f4] rounded-lg hover:bg-slate-100 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {revisionCycles.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-600 font-medium">Belum ada paket revisi yang diunggah.</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Gunakan formulir di samping untuk mengirimkan draf perbaikan pertama.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {revisionCycles.map((cycle) => (
                  <div
                    key={cycle.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#5110f4]/10 text-[#5110f4]">
                          Siklus #{cycle.cycleNumber}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {new Date(cycle.submittedAt).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          cycle.cycleDecisionStatus === "APPROVED_COMPLETE"
                            ? "bg-emerald-100 text-emerald-800"
                            : cycle.cycleDecisionStatus === "REJECTED_NEEDS_REWORK"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-[#f7de50] text-[#0a0118]"
                        }`}
                      >
                        {formatApprovalStatus(cycle.cycleDecisionStatus)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200 italic">
                      "{cycle.studentChangeLog}"
                    </p>

                    {cycle.revisedFileUrl && (
                      <a
                        href={cycle.revisedFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5110f4] hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Lihat Berkas Revisi (PDF)
                      </a>
                    )}

                    {/* Approvals per examiner + Catatan Evaluasi Penguji */}
                    <div className="space-y-2 pt-1">
                      <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                        Status &amp; Catatan Penguji ({cycle.approvals?.length || 0} Dosen):
                      </span>
                      {cycle.approvals?.map((app: any) => (
                        <div
                          key={app.id}
                          className="text-xs p-2.5 bg-white rounded-lg border border-slate-200 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {app.approvalStatus === "APPROVED" ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : app.approvalStatus === "RETURNED_FOR_REVISION" ? (
                                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                              ) : (
                                <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                              )}
                              <span className="font-semibold text-[#0a0118] truncate">
                                {app.examiner?.fullName || "Dosen Penguji"}
                              </span>
                            </div>
                            <span
                              className={`font-bold text-[10px] px-2 py-0.5 rounded-md shrink-0 ${
                                app.approvalStatus === "APPROVED"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : app.approvalStatus === "RETURNED_FOR_REVISION"
                                  ? "bg-rose-50 text-rose-700"
                                  : "bg-[#f7de50] text-[#0a0118]"
                              }`}
                            >
                              {formatApprovalStatus(app.approvalStatus)}
                            </span>
                          </div>

                          {app.revisionNotes?.trim() && (
                            <div
                              className={`p-2 rounded-md text-[11px] leading-relaxed border ${
                                app.approvalStatus === "RETURNED_FOR_REVISION"
                                  ? "bg-rose-50 border-rose-200 text-rose-900"
                                  : "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                              }`}
                            >
                              <strong className="block text-[10px] uppercase tracking-wider mb-0.5">
                                Catatan Penguji:
                              </strong>
                              <span className="whitespace-pre-line">{app.revisionNotes}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

