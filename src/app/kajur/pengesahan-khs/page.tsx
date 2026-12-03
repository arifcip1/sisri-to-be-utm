"use client";

import React, { useState, useEffect } from "react";
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  ShieldCheck,
  FileCheck,
  Loader2,
  RefreshCw,
  Search,
  ExternalLink,
  KeyRound,
  Calendar,
} from "lucide-react";
import { formatProjectStatus } from "@/lib/status-labels";

export default function PengesahanKhsKajurPage() {
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [signingModalOpen, setSigningModalOpen] = useState(false);
  const [passphrase, setPassphrase] = useState("KAJUR-UTM-2026");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successResult, setSuccessResult] = useState<any>(null);

  const fetchCandidateTheses = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("sisri_token");
      const res = await fetch("/api/v1/topics/submissions", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      const allProjects = data.data?.projects || [];

      // Ambil detail SIAKAD untuk setiap project
      const enriched = await Promise.all(
        allProjects.map(async (p: any) => {
          try {
            const khsRes = await fetch(`/api/v1/siakad/khs/${p.id}`, {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const khsData = await khsRes.json();
            return {
              ...p,
              khsDetail: khsData.data,
            };
          } catch {
            return p;
          }
        })
      );

      setProjects(enriched);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandidateTheses();
  }, []);

  const handleOpenSignModal = (proj: any) => {
    setSelectedProject(proj);
    setSigningModalOpen(true);
    setErrorMsg("");
  };

  const handleExecuteSignAndPublish = async () => {
    if (!selectedProject) return;

    setSubmitting(true);
    setErrorMsg("");

    try {
      const token = localStorage.getItem("sisri_token");
      const res = await fetch(`/api/v1/siakad/khs/${selectedProject.id}/sign-publish`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          passphrase,
          notes: "Telah diverifikasi dan disahkan oleh Ketua Jurusan secara digital.",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Gagal mengesahkan KHS.");
      }

      setSuccessResult(data.data);
      setSigningModalOpen(false);
      await fetchCandidateTheses();
    } catch (err: any) {
      setErrorMsg(err.message || "Terjadi kesalahan sistem saat menandatangani KHS.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProjects = projects.filter((p) => {
    const student = p.student;
    return (
      !searchQuery ||
      (student?.fullName || student?.name)?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student?.identityNumber?.includes(searchQuery) ||
      p.currentTitle?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Bersih */}
      <div className="border-b border-[#e4dcf5] pb-4">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
          Pengesahan Digital KHS oleh Ketua Jurusan
        </h1>
        <p className="text-xs text-[#52456b] mt-1">
          Otorisasi tanda tangan digital dan publikasi nilai akhir skripsi ke SIAKAD setelah seluruh Dewan Penguji selesai menilai dan menyetujui revisi.
        </p>
      </div>

      {/* Success Banner jika baru saja mengesahkan */}
      {successResult && (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 shadow-xs space-y-3 animate-in fade-in">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm text-emerald-900">
                  Pengesahan Digital Berhasil! Nilai Resmi Telah Terbit di KHS SIAKAD
                </h4>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Mahasiswa <strong>{successResult.student_name}</strong> ({successResult.student_nim}) resmi berpredikat{" "}
                  <strong>{successResult.final_letter_grade}</strong> ({successResult.final_numeric_score}).
                </p>
              </div>
            </div>
            <button
              onClick={() => setSuccessResult(null)}
              className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold"
            >
              Tutup
            </button>
          </div>

          {/* KPI Metrics Computed */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-emerald-200">
            <div className="p-3 bg-white rounded-xl border border-emerald-200">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Capaian Kontrak KPI K9 (Waktu Publikasi KHS)
              </span>
              <span className="text-lg font-extrabold text-emerald-700">
                {successResult.kpi_metrics?.k9_grade_publication_duration_working_days} Hari Kerja
              </span>
              <span className="text-[11px] text-slate-500 block">
                Dari penetapan nilai hingga tanda tangan Kajur
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-emerald-200">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Capaian Kontrak KPI K10 (Total Durasi Skripsi)
              </span>
              <span className="text-lg font-extrabold text-[#5110f4]">
                {successResult.kpi_metrics?.k10_total_completion_calendar_days} Hari Kalender
              </span>
              <span className="text-[11px] text-slate-500 block">
                Dari pengajuan topik pertama hingga terbit KHS
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari mahasiswa / NIM / judul skripsi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5110f4] text-slate-800"
          />
        </div>

        <button
          type="button"
          onClick={fetchCandidateTheses}
          className="p-2 text-slate-400 hover:text-[#5110f4] rounded-xl hover:bg-slate-100 transition-colors ml-auto"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Theses Candidate Table / List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#5110f4]" />
          <p className="text-sm text-slate-500 font-medium">Memuat data kandidat pengesahan KHS...</p>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <FileCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800">Tidak Ada Data Skripsi</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
            Belum ada data skripsi yang cocok dengan pencarian Anda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((p) => {
            const siakad = p.khsDetail?.siakad;
            const assessProg = p.khsDetail?.assessment_progress;
            const defRev = p.khsDetail?.defense_revision;
            const isPublished = siakad?.is_published;
            const hasGrade = !!siakad?.final_letter_grade;
            const allScored = assessProg ? assessProg.all_examiners_scored : hasGrade;
            const revDone = defRev ? defRev.is_complete : true;
            const canSign = hasGrade && allScored && revDone && !isPublished;

            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-[#e4dcf5] p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Status Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        isPublished
                          ? "bg-emerald-100 text-emerald-800"
                          : canSign
                          ? "bg-[#f7de50] text-[#0a0118]"
                          : "bg-[#f1ecf9] text-[#52456b]"
                      }`}
                    >
                      {isPublished
                        ? "KHS Terpublikasi"
                        : canSign
                        ? "Siap Disahkan Kajur"
                        : formatProjectStatus(p.projectStatus)}
                    </span>
                    <span className="text-[11px] font-bold text-[#52456b]">
                      {p.entryPath}
                    </span>
                  </div>

                  {/* Student Info */}
                  <div>
                    <h3 className="font-bold text-[#0a0118] text-sm">
                      {p.student?.fullName || "Mahasiswa"}
                    </h3>
                    <p className="text-xs text-[#52456b] font-mono">NIM: {p.student?.identityNumber}</p>
                  </div>

                  {/* Title */}
                  <div className="p-3 bg-[#f8f5ff] rounded-xl border border-[#e4dcf5]">
                    <span className="text-[10px] font-bold text-[#52456b] uppercase tracking-wider block">
                      Judul Skripsi
                    </span>
                    <p className="text-xs font-semibold text-[#0a0118] mt-0.5 line-clamp-2">
                      {p.currentTitle}
                    </p>
                  </div>

                  {/* Grade Display */}
                  <div className="p-3 rounded-xl bg-[#fde4d9]/60 border border-[#f9a380]/50 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-[#52456b] uppercase tracking-wider block">
                        Nilai Akhir Sidang
                      </span>
                      <span className="text-xs text-[#0a0118]">
                        Skor Numerik: <strong>{siakad?.final_numeric_score ?? "-"}</strong>
                      </span>
                      {assessProg && assessProg.required_examiners_count > 0 && (
                        <span className="text-[10px] text-[#52456b] block mt-0.5">
                          Penguji Menilai: <strong>{assessProg.scored_examiners_count}/{assessProg.required_examiners_count}</strong>
                          {!revDone && " • Revisi Sidang Belum Selesai"}
                        </span>
                      )}
                    </div>
                    <div className="text-2xl font-black text-[#5110f4] bg-white px-3 py-1 rounded-lg border border-[#e4dcf5]">
                      {siakad?.final_letter_grade || "-"}
                    </div>
                  </div>

                  {/* Timeline Info */}
                  {siakad?.grade_established_at && (
                    <div className="text-[11px] text-[#52456b] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#5110f4]" />
                      <span>
                        Nilai Ditetapkan:{" "}
                        {new Date(siakad.grade_established_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>
                  )}

                  {isPublished && (
                    <div className="text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Ditandatangani oleh {siakad?.kajur_signed_by?.fullName || "Kajur"}</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-[#e4dcf5] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#52456b] truncate">
                    {p.researchField?.name || "Informatika"}
                  </span>

                  {isPublished ? (
                    <span className="px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center gap-1 shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Sah & Terbit
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenSignModal(p)}
                      disabled={!canSign}
                      title={
                        !allScored
                          ? "Menunggu kedua dosen penguji selesai menginput nilai sidang"
                          : !revDone
                          ? "Menunggu revisi sidang disetujui seluruh penguji"
                          : "Sahkan KHS"
                      }
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shrink-0 ${
                        canSign
                          ? "bg-[#5110f4] hover:bg-[#4209cf] text-white"
                          : "bg-[#f1ecf9] text-[#52456b]/60 cursor-not-allowed"
                      }`}
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Sahkan KHS
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tanda Tangan Digital Kajur */}
      {signingModalOpen && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-[#e2d9f8] max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 bg-[#5110f4] text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#5110f4]/50 flex items-center justify-center text-cyan-300 ring-1 ring-cyan-400/30">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white">Otorisasi Tanda Tangan Digital</h3>
                  <p className="text-xs text-blue-200">Pengesahan KHS Skripsi Mahasiswa ke SIAKAD</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2 font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Mahasiswa:</span>
                  <span className="font-bold text-slate-900">{selectedProject.student?.fullName || "Mahasiswa"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">NIM:</span>
                  <span className="font-semibold text-slate-900">{selectedProject.student?.identityNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Nilai Akhir:</span>
                  <span className="font-extrabold text-[#5110f4] text-sm">
                    {selectedProject.khsDetail?.siakad?.final_letter_grade} ({selectedProject.khsDetail?.siakad?.final_numeric_score})
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-slate-500 block">Judul:</span>
                  <span className="font-medium text-slate-800 italic block mt-0.5">
                    "{selectedProject.currentTitle}"
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-slate-800 font-bold uppercase tracking-wider mb-1">
                  Passphrase / PIN Digital Kajur:
                </label>
                <input
                  type="password"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5110f4] text-slate-800 font-mono"
                />
                <span className="text-[10px] text-slate-400 block mt-1">
                  Otentikasi sertifikat digital terenkripsi untuk mengesahkan KHS.
                </span>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSigningModalOpen(false)}
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleExecuteSignAndPublish}
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-[#5110f4] hover:bg-[#4209cf] text-white text-xs font-bold shadow-xs hover:shadow-md transition-all flex items-center gap-1.5"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" />
                )}
                Sahkan & Terbitkan ke SIAKAD
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

