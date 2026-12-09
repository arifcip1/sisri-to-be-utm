"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import ParallelApprovalTracker from "@/components/ParallelApprovalTracker";
import GuidanceQuotaCard from "@/components/GuidanceQuotaCard";
import { formatProjectStatus, formatEventResult } from "@/lib/status-labels";
import {
  FileText,
  Upload,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  MapPin,
  Users,
  ExternalLink,
  GitMerge,
  ArrowRight,
  MessageSquare,
} from "lucide-react";

export default function MahasiswaSemproPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [thesis, setThesis] = useState<any>(null);
  const [semproEvent, setSemproEvent] = useState<any>(null);
  const [approvedLogsCount, setApprovedLogsCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  // Form State
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    const token = localStorage.getItem("sisri_token");
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const headers = { Authorization: `Bearer ${token}` };

      // 1. Ambil data eligibility & proyek aktif
      const eligRes = await fetch("/api/v1/siakad/eligibility", { headers });
      const eligData = await eligRes.json();
      if (eligData.success && eligData.data.activeThesisProject) {
        setThesis(eligData.data.activeThesisProject);
      }

      // 2. Ambil data bimbingan (hitung log APPROVED)
      const guideRes = await fetch("/api/v1/guidance-logs", { headers });
      const guideData = await guideRes.json();
      if (guideData.success && guideData.data.summary) {
        setApprovedLogsCount(guideData.data.summary.approvedPreSemproCount || 0);
      }

      // 3. Ambil data event Sempro jika ada
      const eventRes = await fetch("/api/v1/events?event_type=SEMPRO", { headers });
      const eventData = await eventRes.json();
      if (eventData.success && eventData.data.events?.length > 0) {
        setSemproEvent(eventData.data.events[0]);
      }
    } catch (err) {
      console.error("Gagal memuat data Sempro:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const rawUser = localStorage.getItem("sisri_user");
    if (rawUser) {
      setCurrentUser(JSON.parse(rawUser));
      fetchData();
    } else {
      setLoading(false);
    }
  }, []);

  const handleRegisterSempro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMessage("Silakan pilih berkas naskah proposal skripsi (PDF).");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const token = localStorage.getItem("sisri_token");
    const formData = new FormData();
    formData.append("manuscript_file", file);
    if (thesis?.id) {
      formData.append("thesis_project_id", thesis.id);
    }

    try {
      const res = await fetch("/api/v1/events/sempro/register", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMessage(data.message || "Gagal mengajukan pendaftaran Sempro.");
        setSubmitting(false);
        return;
      }

      setSuccessMessage(
        "Pendaftaran Sempro berhasil! Alur Persetujuan Bertahap aktif: menunggu persetujuan Dospem 1 & Dospem 2 terlebih dahulu, kemudian Kaprodi."
      );
      setTimeout(() => {
        fetchData();
      }, 1500);
    } catch (err: any) {
      setErrorMessage(err.message || "Terjadi kesalahan jaringan.");
    } finally {
      setSubmitting(false);
    }
  };

  const isEligibleForRegistration = approvedLogsCount >= 4;

  return (
    <div className="space-y-8">
      {/* Title Header Ringkas */}
        <div className="border-b border-[#e4dcf5] pb-4">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
            Seminar Proposal
          </h1>
          <p className="text-xs text-[#52456b] mt-1">
            Ajukan pendaftaran Seminar Proposal dan pantau persetujuan pembimbing, Kaprodi, serta penjadwalan otomatis.
          </p>
        </div>

        {/* Info Judul & Dosen Pembimbing */}
        {thesis && (
          <div className="bg-white rounded-2xl border border-[#e2d9f8] p-6 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5110f4] bg-[#f8f5ff] px-2 py-0.5 rounded">
              Skripsi Terdaftar
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-2">
              {thesis.currentTitle}
            </h2>
            <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-600">
              <div>
                Dospem 1: <strong className="text-slate-900">{thesis.supervisor1?.fullName}</strong>
              </div>
              <div>
                Dospem 2: <strong className="text-slate-900">{thesis.supervisor2?.fullName}</strong>
              </div>
              <div>
                Status: <strong className="text-[#5110f4]">{formatProjectStatus(thesis.projectStatus)}</strong>
              </div>
            </div>
          </div>
        )}

        {/* Jika Sudah Terdaftar Sempro: Tampilkan Parallel Tracker */}
        {semproEvent ? (
          <div className="space-y-6">
            <ParallelApprovalTracker
              eventType="SEMPRO"
              systemPrereqValid={semproEvent.verifyKrsAndPrereqStatus}
              prereqVerifiedAt={semproEvent.prereqVerifiedAt}
              prereqTitle="Pemeriksaan Sistem: >= 4 Log Bimbingan ACC"
              sup1={{
                name: thesis?.supervisor1?.fullName || "Dosen Pembimbing 1",
                status: semproEvent.sup1ApprovalStatus,
                approvedAt: semproEvent.sup1ApprovedAt,
              }}
              sup2={{
                name: thesis?.supervisor2?.fullName || "Dosen Pembimbing 2",
                status: semproEvent.sup2ApprovalStatus,
                approvedAt: semproEvent.sup2ApprovedAt,
              }}
              kaprodi={{
                status: semproEvent.kaprodiApprovalStatus,
                approvedAt: semproEvent.kaprodiApprovedAt,
              }}
              schedule={
                semproEvent.scheduledStartAt
                  ? {
                      scheduledStartAt: semproEvent.scheduledStartAt,
                      scheduledEndAt: semproEvent.scheduledEndAt,
                      roomName: semproEvent.room?.roomName || "Ruang Sidang Utama",
                      roomCode: semproEvent.room?.roomCode || "R-SIDANG-1",
                      examiners: semproEvent.examiners?.map((ex: any) => ({
                        fullName: ex.lecturer?.fullName,
                        role: ex.examinerRole,
                      })),
                    }
                  : null
              }
            />

            {/* Hasil Keputusan & Catatan Berita Acara Dewan Penguji */}
            {semproEvent.eventResult && semproEvent.eventResult !== "PENDING" && (
              <div
                className={`rounded-2xl border p-5 space-y-3 shadow-xs ${
                  semproEvent.eventResult === "LULUS_TANPA_REVISI"
                    ? "bg-emerald-50 border-emerald-200"
                    : semproEvent.eventResult === "LULUS_BERSYARAT_REVISI"
                    ? "bg-amber-50 border-amber-200"
                    : "bg-red-50 border-red-200"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`p-2 rounded-xl ${
                        semproEvent.eventResult === "LULUS_TANPA_REVISI"
                          ? "bg-emerald-600 text-white"
                          : semproEvent.eventResult === "LULUS_BERSYARAT_REVISI"
                          ? "bg-amber-600 text-white"
                          : "bg-red-600 text-white"
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
                        Keputusan Resmi Dewan Penguji Sempro
                      </span>
                      <h3 className="text-sm font-extrabold text-[#0a0118]">
                        {formatEventResult(semproEvent.eventResult)}
                      </h3>
                    </div>
                  </div>

                  {semproEvent.eventResult === "LULUS_BERSYARAT_REVISI" && (
                    <Link
                      href="/mahasiswa/revisi-sempro"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5110f4] hover:bg-[#4209cf] text-white text-xs font-bold transition shrink-0 self-start sm:self-center"
                    >
                      Unggah Revisi Sempro
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}

                  {semproEvent.eventResult === "LULUS_TANPA_REVISI" && (
                    <Link
                      href="/mahasiswa/riset-monitoring"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shrink-0 self-start sm:self-center"
                    >
                      Buka Monitoring Riset
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-white/90 border border-slate-200/80 text-xs space-y-1">
                  <span className="text-[11px] font-bold text-[#0a0118] block">
                    Catatan Berita Acara / Arahan Revisi Penguji:
                  </span>
                  <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                    {semproEvent.minutesOfEventNotes?.trim()
                      ? semproEvent.minutesOfEventNotes
                      : "Tidak ada catatan perbaikan tertulis pada berita acara."}
                  </p>
                  {semproEvent.actualExecutedAt && (
                    <span className="text-[10px] text-slate-500 block pt-1">
                      Ditetapkan pada:{" "}
                      {new Date(semproEvent.actualExecutedAt).toLocaleString("id-ID")}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Lampiran Naskah yang Diunggah */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#5110f4]" />
                <span className="font-semibold text-slate-900">Naskah Proposal Terdaftar:</span>
                <span className="text-slate-500 font-mono text-[11px]">
                  {semproEvent.manuscriptFileUrl}
                </span>
              </div>
              <a
                href={semproEvent.manuscriptFileUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-[#f8f5ff] text-[#5110f4] hover:bg-[#5110f4]/10 font-bold flex items-center gap-1 transition"
              >
                Unduh PDF
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ) : (
          /* Jika Belum Terdaftar: Form Pendaftaran Sempro dengan Guard */
          <div className="space-y-6">
            {/* Kartu Kuota Bimbingan */}
            <GuidanceQuotaCard
              approvedCount={approvedLogsCount}
              requiredCount={4}
              projectStatus={thesis?.projectStatus}
            />

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-100">
                <div className="p-3 bg-[#5110f4]/10 text-[#5110f4] rounded-xl">
                  <GitMerge className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Formulir Pendaftaran Seminar Proposal
                  </h3>
                  <p className="text-xs text-slate-500">
                    Sistem akan memvalidasi kuota 4 bimbingan dan memulai alur Persetujuan Bertahap (Dospem 1 &amp; 2 → Kaprodi → Jadwal Otomatis)
                  </p>
                </div>
              </div>

              {errorMessage && (
                <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {successMessage && (
                <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSempro} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase mb-1">
                    Unggah Berkas Naskah Proposal Skripsi (PDF Maks 20MB)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setFile(e.target.files[0]);
                      }
                    }}
                    disabled={!isEligibleForRegistration || submitting}
                    className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#f8f5ff] file:text-[#5110f4] hover:file:bg-[#5110f4]/10 cursor-pointer disabled:opacity-50"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Format harus PDF dan telah disetujui untuk diseminarkan oleh kedua pembimbing.
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    {isEligibleForRegistration
                      ? "✓ Syarat 4 log bimbingan ACC terpenuhi."
                      : "✕ Kuota 4 bimbingan belum lengkap. Form dinonaktifkan."}
                  </span>

                  <button
                    type="submit"
                    disabled={!isEligibleForRegistration || !file || submitting}
                    className="px-6 py-2.5 bg-[#5110f4] hover:bg-[#4209cf] text-white rounded-xl text-xs font-bold shadow transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {submitting ? "Memproses..." : "Daftar Seminar Proposal"}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
    </div>
  );
}

