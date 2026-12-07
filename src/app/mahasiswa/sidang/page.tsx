"use client";

import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import ParallelApprovalTracker from "@/components/ParallelApprovalTracker";
import {
  FileText,
  Calendar,
  CheckCircle,
  AlertTriangle,
  Upload,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Clock,
} from "lucide-react";

export default function MahasiswaSidangPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [thesis, setThesis] = useState<any>(null);
  const [siakadRecord, setSiakadRecord] = useState<any>(null);
  const [defenseEvent, setDefenseEvent] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Form
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    const token = localStorage.getItem("sisri_token");
    if (!token) return;

    try {
      const headers = { Authorization: `Bearer ${token}` };

      // 1. Eligibility & Siakad
      const resElig = await fetch("/api/v1/siakad/eligibility", { headers });
      const dataElig = await resElig.json();
      if (dataElig.success) {
        setThesis(dataElig.data.activeThesisProject);
        setSiakadRecord(dataElig.data.academic_metrics);
      }

      // 2. Defense Event
      const resEvent = await fetch("/api/v1/events?event_type=SIDANG", { headers });
      const dataEvent = await resEvent.json();
      if (dataEvent.success && dataEvent.data.events?.length > 0) {
        setDefenseEvent(dataEvent.data.events[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const raw = localStorage.getItem("sisri_user");
    if (raw) {
      setCurrentUser(JSON.parse(raw));
      fetchData();
    }
  }, []);

  const handleRegisterDefense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMessage("Silakan pilih berkas naskah lengkap skripsi (PDF).");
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
      const res = await fetch("/api/v1/events/defense/register", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMessage(data.message || "Gagal mendaftarkan Sidang Skripsi.");
        setSubmitting(false);
        return;
      }

      setSuccessMessage(
        "Pendaftaran Sidang Skripsi berhasil! Alur Persetujuan Bertahap aktif: menunggu persetujuan Dospem 1 & 2, lalu Kaprodi."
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

  const now = new Date();
  const isCooldownPassed = thesis?.minDefenseEligibleDate
    ? now >= new Date(thesis.minDefenseEligibleDate)
    : false;
  const isResearchValidated =
    !!thesis?.researchValidatedBySup1At && !!thesis?.researchValidatedBySup2At;
  const isKrsActive = siakadRecord?.is_thesis_krs_taken ?? false;

  const canRegisterDefense = isCooldownPassed && isResearchValidated && isKrsActive;

  return (
    <div className="space-y-8">
      <div className="border-b border-[#e4dcf5] pb-4">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
            Sidang Skripsi
          </h1>
          <p className="text-xs text-[#52456b] mt-1">
            Periksa kelengkapan 3 prasyarat sidang, unggah naskah akhir, dan pantau persetujuan serta jadwal ujian.
          </p>
        </div>

        {/* Status Prasyarat Sidang */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div
            className={`p-4 rounded-2xl border text-xs ${
              isCooldownPassed
                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                : "bg-amber-50 border-amber-200 text-amber-950"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold uppercase tracking-wider text-[10px]">
                Prasyarat 1: Cooldown Waktu
              </span>
              {isCooldownPassed ? (
                <CheckCircle className="w-4 h-4 text-emerald-600" />
              ) : (
                <Clock className="w-4 h-4 text-amber-600 animate-spin" />
              )}
            </div>
            <div className="font-bold text-sm">Jeda Minimal 2 Bulan Riset</div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {isCooldownPassed
                ? "Lolos jeda waktu 2 bulan pasca-Sempro."
                : `Belum memenuhi jeda (hingga ${thesis?.minDefenseEligibleDate ? new Date(thesis.minDefenseEligibleDate).toLocaleDateString("id-ID") : "..."}).`}
            </p>
          </div>

          <div
            className={`p-4 rounded-2xl border text-xs ${
              isResearchValidated
                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                : "bg-amber-50 border-amber-200 text-amber-950"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold uppercase tracking-wider text-[10px]">
                Prasyarat 2: Hasil Riset
              </span>
              {isResearchValidated ? (
                <CheckCircle className="w-4 h-4 text-emerald-600" />
              ) : (
                <Clock className="w-4 h-4 text-amber-600" />
              )}
            </div>
            <div className="font-bold text-sm">Validasi Dospem 1 & 2</div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {isResearchValidated
                ? "Hasil riset telah divalidasi oleh kedua pembimbing."
                : "Menunggu validasi hasil penelitian dari Dospem 1 & 2."}
            </p>
          </div>

          <div
            className={`p-4 rounded-2xl border text-xs ${
              isKrsActive
                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                : "bg-red-50 border-red-200 text-red-950"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold uppercase tracking-wider text-[10px]">
                Prasyarat 3: KRS SIAKAD
              </span>
              {isKrsActive ? (
                <CheckCircle className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-600" />
              )}
            </div>
            <div className="font-bold text-sm">KRS Skripsi Semester Aktif</div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {isKrsActive
                ? "Mata kuliah Skripsi aktif pada KRS SIAKAD."
                : "KRS Skripsi belum aktif pada SIAKAD semester ini."}
            </p>
          </div>
        </div>

        {/* Jika Sudah Terdaftar Sidang */}
        {defenseEvent ? (
          <div className="space-y-6">
            <ParallelApprovalTracker
              eventType="SIDANG"
              systemPrereqValid={defenseEvent.verifyKrsAndPrereqStatus}
              prereqVerifiedAt={defenseEvent.prereqVerifiedAt}
              prereqTitle="Verifikasi KRS SIAKAD & Cooldown 2 Bulan"
              sup1={{
                name: thesis?.supervisor1?.fullName || "Dosen Pembimbing 1",
                status: defenseEvent.sup1ApprovalStatus,
                approvedAt: defenseEvent.sup1ApprovedAt,
              }}
              sup2={{
                name: thesis?.supervisor2?.fullName || "Dosen Pembimbing 2",
                status: defenseEvent.sup2ApprovalStatus,
                approvedAt: defenseEvent.sup2ApprovedAt,
              }}
              kaprodi={{
                status: defenseEvent.kaprodiApprovalStatus,
                approvedAt: defenseEvent.kaprodiApprovedAt,
              }}
              schedule={
                defenseEvent.scheduledStartAt
                  ? {
                      scheduledStartAt: defenseEvent.scheduledStartAt,
                      scheduledEndAt: defenseEvent.scheduledEndAt,
                      roomName: defenseEvent.room?.roomName || "Ruang Sidang Utama FT UTM",
                      roomCode: defenseEvent.room?.roomCode || "R-SIDANG-1",
                      examiners: defenseEvent.examiners?.map((ex: any) => ({
                        fullName: ex.lecturer?.fullName,
                        role: ex.examinerRole,
                      })),
                    }
                  : null
              }
            />

            <div className="p-4 bg-white rounded-2xl border border-slate-200 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#5110f4]" />
                <span className="font-semibold text-slate-900">Berkas Naskah Sidang Terdaftar:</span>
                <span className="text-slate-500 font-mono text-[11px]">
                  {defenseEvent.manuscriptFileUrl}
                </span>
              </div>
              <a
                href={defenseEvent.manuscriptFileUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-[#f8f5ff] text-[#5110f4] hover:bg-[#5110f4]/10 font-bold flex items-center gap-1 transition"
              >
                Unduh Naskah
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ) : (
          /* Form Pendaftaran Sidang */
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Formulir Pendaftaran Sidang Skripsi
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Pastikan naskah lengkap skripsi telah disetujui untuk diujikan pada sidang sarjana.
            </p>

            {errorMessage && (
              <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            <form onSubmit={handleRegisterDefense} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase mb-1">
                  Unggah Naskah Lengkap Skripsi (PDF Maks 20MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setFile(e.target.files[0]);
                    }
                  }}
                  disabled={!canRegisterDefense || submitting}
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#f8f5ff] file:text-[#5110f4] hover:file:bg-[#5110f4]/10 cursor-pointer disabled:opacity-50"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  {canRegisterDefense
                    ? "✓ Seluruh 3 prasyarat terpenuhi. Pendaftaran dibuka."
                    : "✕ Prasyarat belum terpenuhi lengkap. Tombol pendaftaran dinonaktifkan."}
                </span>

                <button
                  type="submit"
                  disabled={!canRegisterDefense || !file || submitting}
                  className="px-6 py-2.5 bg-[#5110f4] hover:bg-[#4209cf] text-white rounded-xl text-xs font-bold shadow transition disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting ? "Memproses..." : "Daftar Sidang Skripsi"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        )}
    </div>
  );
}

