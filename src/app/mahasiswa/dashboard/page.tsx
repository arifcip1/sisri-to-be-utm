"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  BookOpen,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  FileText,
  UserCheck,
  Calendar,
  Lock,
  Layers,
} from "lucide-react";
import { formatProjectStatus } from "@/lib/status-labels";

const PROJECT_STATES = [
  { key: "TOPIC_SUBMISSION", label: "Pengajuan Topik" },
  { key: "GUIDANCE_PROPOSAL", label: "Bimbingan Proposal" },
  { key: "SEMPRO_REGISTERED", label: "Seminar Proposal" },
  { key: "SEMPRO_REVISION", label: "Revisi Proposal" },
  { key: "RESEARCH_IN_PROGRESS", label: "Penelitian Riset" },
  { key: "DEFENSE_REGISTERED", label: "Sidang Skripsi" },
  { key: "DEFENSE_REVISION", label: "Revisi Sidang" },
  { key: "COMPLETED_GRADED", label: "Lulus & KHS Terbit" },
];

export default function MahasiswaDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [eligibilityData, setEligibilityData] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("sisri_token");
    if (!token) {
      router.push("/login");
      return;
    }

    fetch("/api/v1/siakad/eligibility", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setEligibilityData(data.data);
        } else {
          setErrorMsg(data.message);
        }
      })
      .catch((err) => setErrorMsg("Gagal memuat status akademik."))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        Memuat dashboard mahasiswa...
      </div>
    );
  }

  const currentProject = eligibilityData?.current_project;
  const currentStatus = currentProject?.project_status || "BELUM_ADA_PROYEK";
  const approvedPreSemproCount = eligibilityData?.approved_pre_sempro_count || 0;
  const metrics = eligibilityData?.academic_metrics;
  const advisor = eligibilityData?.academic_advisor_dospem_1;

  // Find step index
  const currentStepIdx = PROJECT_STATES.findIndex((s) => s.key === currentStatus);

  return (
    <div className="space-y-8">
      {/* Welcome Header Ringkas & Bersih (Tanpa Hero Banner AI Slop Raksasa) */}
      <div className="bg-white border border-[#e4dcf5] p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#52456b]">
            NIM: <span className="font-mono text-[#0a0118]">{eligibilityData?.student?.identityNumber}</span> • Semester {metrics?.active_semester_code || "2026/2027-GANJIL"}
          </p>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight mt-1">
            Selamat Datang, {eligibilityData?.student?.fullName}
          </h1>
        </div>

        {/* Status Pill Bahasa Indonesia */}
        <div className="shrink-0 flex items-center gap-3 bg-[#fde4d9] text-[#0a0118] px-4 py-3 rounded-xl">
          <div className="p-2 rounded-lg bg-[#5110f4] text-white">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] text-[#52456b] font-bold uppercase tracking-wider">Status Skripsi</div>
            <div className="text-xs font-extrabold text-[#0a0118]">
              {formatProjectStatus(currentStatus)}
            </div>
          </div>
        </div>
      </div>

      {/* Stepper Status Skripsi (State Machine Visualizer) */}
      <div className="bg-white p-6 rounded-xl border border-border shadow-xs">
        <h2 className="text-sm font-bold text-foreground mb-6 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#5110f4]" />
          Progres Tahapan Skripsi (State Machine To-Be)
        </h2>

        <div className="overflow-x-auto pb-4">
          <div className="flex items-center min-w-[760px] justify-between relative">
            {/* Connecting line */}
            <div className="absolute top-4 left-6 right-6 h-0.5 bg-slate-200 -z-0" />

            {PROJECT_STATES.map((step, idx) => {
              const isPast = currentStepIdx > idx || currentStatus === "COMPLETED_GRADED";
              const isCurrent = currentStepIdx === idx;
              const isFuture = currentStepIdx < idx;

              return (
                <div key={step.key} className="flex flex-col items-center relative z-10 text-center px-1">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
                      isPast
                        ? "bg-emerald-600 text-white shadow-xs"
                        : isCurrent
                        ? "bg-[#5110f4] text-white ring-4 ring-[#5110f4]/20 shadow-md"
                        : "bg-white border-2 border-slate-300 text-slate-400"
                    }`}
                  >
                    {isPast ? "✓" : idx + 1}
                  </div>
                  <span
                    className={`text-[11px] font-semibold mt-2.5 max-w-[85px] leading-tight block ${
                      isCurrent
                        ? "text-[#5110f4] font-bold"
                        : isPast
                        ? "text-foreground"
                        : "text-slate-400"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {currentStatus === "EXPIRED_CHANGE_TOPIC" && (
          <div className="mt-4 p-4 rounded-lg bg-red-50 border border-red-300 text-red-800 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
              <span>
                <strong>Batas Waktu Penelitian 2 Semester Terlampaui!</strong> Status proyek telah diubah menjadi EXPIRED_CHANGE_TOPIC. Anda wajib membatalkan dan mengajukan topik baru.
              </span>
            </div>
            <Link
              href="/mahasiswa/inisiasi-topik"
              className="px-3 py-1.5 bg-red-600 text-white rounded-md text-xs font-semibold hover:bg-red-700 transition shrink-0"
            >
              Ganti Topik Baru
            </Link>
          </div>
        )}
      </div>

      {/* Grid: SIAKAD Card & Next Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri: Sinkronisasi SIAKAD Real-time (Start Event Check) */}
        <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-border shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#5110f4]" />
              Data Sinkronisasi SIAKAD
            </h3>
            <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded border border-emerald-200">
              Live Real-Time
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground">Total SKS Ditempuh:</span>
              <span className="font-mono font-bold text-foreground">
                {metrics?.total_sks_completed} SKS{" "}
                {metrics?.total_sks_completed >= 120 ? (
                  <span className="text-emerald-600 font-sans font-semibold">(Memenuhi &ge; 120)</span>
                ) : (
                  <span className="text-red-600 font-sans font-semibold">(Kurang &lt; 120)</span>
                )}
              </span>
            </div>

            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground">Kelulusan Mata Kuliah Wajib:</span>
              <span className={`font-semibold ${metrics?.mandatory_courses_passed ? "text-emerald-600" : "text-red-600"}`}>
                {metrics?.mandatory_courses_passed ? "Lulus Seluruhnya" : "Belum Lengkap"}
              </span>
            </div>

            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground">Status MBKM Riset:</span>
              <span className="font-semibold text-foreground">
                {metrics?.is_mbkm_research_completed ? "Lulus (Dapat Konversi)" : "Bukan Peserta MBKM"}
              </span>
            </div>

            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground">KRS Skripsi Semester Aktif:</span>
              <span className={`font-semibold ${metrics?.is_thesis_krs_taken ? "text-emerald-600" : "text-amber-600"}`}>
                {metrics?.is_thesis_krs_taken ? "Aktif Diambil" : "Belum Diambil"}
              </span>
            </div>

            <div className="pt-3 border-t border-border">
              <div className="text-[11px] text-muted-foreground font-medium mb-1">
                Dosen Wali Akademik (SIAKAD):
              </div>
              <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[#5110f4]" />
                {advisor?.fullName || "Belum Ditetapkan"}
              </div>
              <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
                NIP: {advisor?.identityNumber}
              </div>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Card Aksi & Proyek Aktif */}
        <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-border shadow-xs">
          <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#5110f4]" />
            Detail Skripsi Aktif & Aksi Alur
          </h3>

          {currentProject ? (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-xs text-muted-foreground font-medium">Judul Skripsi:</div>
                <div className="text-sm font-bold text-foreground leading-snug">
                  {currentProject.current_title}
                </div>
                <div className="flex flex-wrap gap-2 pt-2 text-[11px] text-muted-foreground">
                  <span className="bg-white px-2 py-0.5 rounded border border-border">
                    Bidang: <strong>{currentProject.research_field?.name}</strong>
                  </span>
                  <span className="bg-white px-2 py-0.5 rounded border border-border">
                    Jalur: <strong>{currentProject.entry_path}</strong>
                  </span>
                  {currentProject.supervisor_1 && (
                    <span className="bg-white px-2 py-0.5 rounded border border-border">
                      Dospem 1: <strong>{currentProject.supervisor_1?.fullName}</strong>
                    </span>
                  )}
                  {currentProject.supervisor_2 && (
                    <span className="bg-white px-2 py-0.5 rounded border border-border">
                      Dospem 2: <strong>{currentProject.supervisor_2?.fullName}</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Status info & Smart Next-Action Buttons (Sesuai 9 State Machine) */}
              <div className="flex flex-wrap gap-3 pt-2">
                {currentStatus === "TOPIC_SUBMISSION" && (
                  <div className="w-full p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
                    Pengajuan topik Anda sedang dalam antrean validasi oleh Dosen Pembimbing 1 dan Dosen Pembimbing 2 (Batas SLA: 3 Hari Kerja).
                  </div>
                )}

                {currentStatus === "GUIDANCE_PROPOSAL" && (
                  <>
                    <div className="w-full p-3 rounded-xl bg-[#5110f4]/5 border border-[#5110f4]/20 text-xs text-foreground flex items-center justify-between">
                      <span>Progres Log Bimbingan Pra-Sempro (Syarat Minimal 4 ACC):</span>
                      <strong className={approvedPreSemproCount >= 4 ? "text-emerald-700" : "text-[#5110f4]"}>
                        {approvedPreSemproCount} / 4 Log Disetujui
                      </strong>
                    </div>

                    {approvedPreSemproCount >= 4 && (
                      <Link
                        href="/mahasiswa/sempro"
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5110f4] text-white text-xs font-bold rounded-xl hover:bg-[#4209cf] transition shadow-sm"
                      >
                        <span>Daftar Seminar Proposal (P3)</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    )}

                    <Link
                      href="/mahasiswa/bimbingan"
                      className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition shadow-xs ${
                        approvedPreSemproCount >= 4
                          ? "border border-[#5110f4]/30 bg-[#5110f4]/10 text-[#5110f4] hover:bg-[#5110f4]/15"
                          : "bg-[#5110f4] text-white hover:bg-[#4209cf]"
                      }`}
                    >
                      <span>Masuk ke Modul Bimbingan</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </>
                )}

                {currentStatus === "SEMPRO_REGISTERED" && (
                  <Link
                    href="/mahasiswa/sempro"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5110f4] text-white text-xs font-bold rounded-xl hover:bg-[#4209cf] transition shadow-sm"
                  >
                    <span>Pantau Jadwal & Persetujuan Sempro</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}

                {currentStatus === "SEMPRO_REVISION" && (
                  <Link
                    href="/mahasiswa/revisi-sempro"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5110f4] text-white text-xs font-bold rounded-xl hover:bg-[#4209cf] transition shadow-sm"
                  >
                    <span>Unggah Revisi Seminar Proposal (P4)</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}

                {currentStatus === "RESEARCH_IN_PROGRESS" && (
                  <>
                    <Link
                      href="/mahasiswa/sidang"
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5110f4] text-white text-xs font-bold rounded-xl hover:bg-[#4209cf] transition shadow-sm"
                    >
                      <span>Pendaftaran Sidang Skripsi (P6)</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href="/mahasiswa/riset-monitoring"
                      className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#5110f4]/30 bg-[#5110f4]/10 text-[#5110f4] text-xs font-bold rounded-xl hover:bg-[#5110f4]/15 transition"
                    >
                      <span>Monitoring Periode Riset (P5)</span>
                    </Link>
                  </>
                )}

                {currentStatus === "DEFENSE_REGISTERED" && (
                  <Link
                    href="/mahasiswa/sidang"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5110f4] text-white text-xs font-bold rounded-xl hover:bg-[#4209cf] transition shadow-sm"
                  >
                    <span>Pantau Jadwal Sidang Skripsi</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}

                {currentStatus === "DEFENSE_REVISION" && (
                  <Link
                    href="/mahasiswa/revisi-sidang"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5110f4] text-white text-xs font-bold rounded-xl hover:bg-[#4209cf] transition shadow-sm"
                  >
                    <span>Unggah Revisi Sidang (P7)</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}

                {currentStatus === "COMPLETED_GRADED" && (
                  <Link
                    href="/mahasiswa/khs-nilai"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition shadow-sm"
                  >
                    <span>Lihat Nilai & KHS Resmi SIAKAD</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}

                <Link
                  href="/mahasiswa/inisiasi-topik"
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-border bg-white text-foreground text-xs font-semibold rounded-xl hover:bg-muted transition"
                >
                  <span>Lihat Riwayat Topik</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 space-y-3">
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Anda belum memiliki proyek skripsi yang diajukan. Mulai dengan mengajukan draf topik sekarang.
              </p>
              {eligibilityData?.eligibility?.can_initiate_thesis ? (
                <Link
                  href="/mahasiswa/inisiasi-topik"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5110f4] text-white text-xs font-bold rounded-lg hover:bg-[#4209cf] transition shadow-sm"
                >
                  <span>Mulai Inisiasi & Pengajuan Topik</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg inline-block text-left">
                  <div className="font-bold flex items-center gap-1.5 mb-1">
                    <Lock className="w-4 h-4" /> Form Inisiasi Terkunci
                  </div>
                  <div>{eligibilityData?.eligibility?.ineligibility_reason}</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

