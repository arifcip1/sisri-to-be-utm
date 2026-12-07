"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SlaTimerBadge from "@/components/SlaTimerBadge";
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Clock,
  Lock,
  ArrowRight,
  UserCheck,
  AlertTriangle,
  BookOpen,
  GitMerge,
  Layers,
  Loader2,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { formatProjectStatus, formatApprovalStatus } from "@/lib/status-labels";

export default function InisiasiTopikPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadingLecturers, setLoadingLecturers] = useState(false);
  const [eligibility, setEligibility] = useState<any>(null);
  const [fields, setFields] = useState<any[]>([]);
  const [lecturers, setLecturers] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);

  // Form states
  const [entryPath, setEntryPath] = useState<"REGULER" | "MBKM_RISET">("REGULER");
  const [selectedFieldId, setSelectedFieldId] = useState("");
  const [proposedTitle, setProposedTitle] = useState("");
  const [proposedSupervisor1Id, setProposedSupervisor1Id] = useState("");
  const [proposedSupervisor2Id, setProposedSupervisor2Id] = useState("");
  const [consultationDate, setConsultationDate] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const fetchData = useCallback(async () => {
    const token = localStorage.getItem("sisri_token");
    if (!token) {
      router.push("/login");
      return;
    }

    try {
      const headers = { Authorization: `Bearer ${token}` };

      // 1. Eligibility & advisor
      const eligRes = await fetch("/api/v1/siakad/eligibility", { headers });
      const eligData = await eligRes.json();
      if (eligData.success) {
        setEligibility(eligData.data);
        if (eligData.data.academic_metrics?.is_mbkm_research_completed) {
          setEntryPath("MBKM_RISET");
          if (eligData.data.academic_metrics.mbkm_research_title && !proposedTitle) {
            setProposedTitle(eligData.data.academic_metrics.mbkm_research_title);
          }
        }
      }

      // 2. Submissions history
      const subRes = await fetch("/api/v1/topics/submissions", { headers });
      const subData = await subRes.json();
      if (subData.success) {
        setSubmissions(subData.data.submissions || []);
      }

      // 3. Master 4 Bidang Keahlian (KK, TPL, NLP, STJ) & semua dosen aktif (termasuk Dosen Wali bila bidang & kuota sesuai)
      const fieldRes = await fetch("/api/v1/lecturers/availability");
      const fieldData = await fieldRes.json();
      if (fieldData.success) {
        setFields(fieldData.data.research_fields || []);
        if (!selectedFieldId) {
          setLecturers(fieldData.data.lecturers || []);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Fetch lecturers when selectedFieldId changes (mendukung pilihan Calon Dospem 1 & Calon Dospem 2)
  useEffect(() => {
    if (loading) return;
    const params = new URLSearchParams();
    if (selectedFieldId) params.set("research_field_id", selectedFieldId);

    const url = `/api/v1/lecturers/availability${params.toString() ? `?${params.toString()}` : ""}`;
    setLoadingLecturers(true);

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setLecturers(data.data.lecturers || []);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingLecturers(false));
  }, [selectedFieldId, loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const token = localStorage.getItem("sisri_token");
    if (!token) return;

    if (!selectedFieldId) {
      setFeedback({ type: "error", message: "Silakan pilih Bidang Keahlian terlebih dahulu." });
      return;
    }

    if (!proposedSupervisor1Id) {
      setFeedback({ type: "error", message: "Silakan pilih Calon Dosen Pembimbing 1." });
      return;
    }

    if (!proposedSupervisor2Id) {
      setFeedback({ type: "error", message: "Silakan pilih Calon Dosen Pembimbing 2." });
      return;
    }

    if (proposedSupervisor1Id === proposedSupervisor2Id) {
      setFeedback({
        type: "error",
        message: "Calon Dosen Pembimbing 1 dan Calon Dosen Pembimbing 2 tidak boleh sama.",
      });
      return;
    }

    if (!file) {
      setFeedback({ type: "error", message: "File PDF draf proposal wajib diunggah." });
      return;
    }

    setSubmitting(true);
    const formData = new FormData();
    formData.append("entry_path", entryPath);
    formData.append("research_field_id", selectedFieldId);
    formData.append("proposed_title", proposedTitle);
    formData.append("proposed_supervisor_1_id", proposedSupervisor1Id);
    formData.append("proposed_supervisor_2_id", proposedSupervisor2Id);
    if (consultationDate) {
      formData.append("consultation_date_with_advisor", consultationDate);
    }
    formData.append("draft_proposal_file", file);

    try {
      const res = await fetch("/api/v1/topics/submit", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Gagal mengirim pengajuan." });
      } else {
        setFeedback({
          type: "success",
          message:
            "Pengajuan topik berhasil dikirim dan langsung masuk ke antrean validasi Calon Dosen Pembimbing 1 & Calon Dosen Pembimbing 2! SLA Timer 3 Hari Kerja telah aktif.",
        });
        setProposedTitle("");
        setProposedSupervisor1Id("");
        setProposedSupervisor2Id("");
        setFile(null);
        await fetchData();
      }
    } catch {
      setFeedback({ type: "error", message: "Terjadi kesalahan jaringan." });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="w-6 h-6 animate-spin text-[#5110f4]" />
        <span>Memuat modul inisiasi & riwayat topik...</span>
      </div>
    );
  }

  const isEligible = eligibility?.eligibility?.can_initiate_thesis;
  const advisor = eligibility?.academic_advisor_dospem_1;
  const currentProject = eligibility?.current_project;
  const currentStatus = currentProject?.project_status || "BELUM_ADA_PROYEK";
  const approvedPreSemproCount = eligibility?.approved_pre_sempro_count || 0;
  const latestSubmission = submissions[0] || null;

  // Tentukan mode tampilan kolom kiri sesuai state machine
  const isTopicApprovedAndActive =
    currentProject &&
    !["TOPIC_SUBMISSION", "EXPIRED_CHANGE_TOPIC"].includes(currentStatus);

  const isSubmissionPending =
    currentStatus === "TOPIC_SUBMISSION" &&
    latestSubmission?.validation_status?.final_decision_status === "PENDING";

  const canShowNewTopicForm = !isTopicApprovedAndActive && !isSubmissionPending;

  const statusBadgeStyle = (st: string) => {
    if (st === "APPROVED") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (st === "REJECTED") return "bg-red-50 text-red-700 border-red-200";
    return "bg-amber-50 text-amber-800 border-amber-200";
  };

  return (
    <div className="space-y-8">
      {/* Page Title Ringkas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e4dcf5] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
            Inisiasi & Riwayat Pengajuan Topik
          </h1>
          <p className="text-xs text-[#52456b] mt-1">
            Ajukan judul proposal, pilih bidang keahlian serta calon Dosen Pembimbing 1 & 2 sesuai sisa kuota aktif, dan pantau status persetujuan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchData()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e4dcf5] bg-white text-xs font-semibold text-[#0a0118] hover:bg-[#f1ecf9] transition self-start"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#5110f4]" />
          Muat Ulang
        </button>
      </div>

      {/* SKS Eligibility Alert if NOT Eligible */}
      {!isEligible && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-sm mb-1">Pengajuan Topik Terkunci Oleh Sistem (SIAKAD Guard)</div>
            <p>{eligibility?.eligibility?.ineligibility_reason}</p>
            <div className="mt-2 text-[11px] font-mono text-red-700">
              Capaian SKS Anda: <strong>{eligibility?.academic_metrics?.total_sks_completed} SKS</strong> (Syarat minimal: 120 SKS & MK Wajib Lulus).
            </div>
          </div>
        </div>
      )}

      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs flex items-start gap-2.5 border ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* KOLOM KIRI: Dinamis berdasarkan State Machine */}
        <div className="lg:col-span-7 space-y-5">
          {/* KONDISI 1: Topik Sudah Disetujui & Aktif (Misal Dimas Prayogo, Eka Saputri) */}
          {isTopicApprovedAndActive && (
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-emerald-200 shadow-xs space-y-5">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      Topik Disetujui & Aktif
                    </span>
                    <h2 className="text-base font-extrabold text-foreground mt-1">
                      Topik Skripsi Anda Sudah Ditetapkan
                    </h2>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#5110f4]/10 text-[#5110f4] border border-[#5110f4]/20">
                  {formatProjectStatus(currentStatus)}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-muted/60 border border-border space-y-3">
                <div>
                  <span className="text-[11px] font-semibold text-muted-foreground block">
                    Judul Skripsi Resmi:
                  </span>
                  <p className="text-sm font-bold text-foreground mt-0.5 leading-snug">
                    {currentProject.current_title}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border text-xs">
                  <div>
                    <span className="text-[11px] text-muted-foreground block">Bidang Keahlian:</span>
                    <strong className="text-foreground">{currentProject.research_field?.name || "-"}</strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-muted-foreground block">Jalur Masuk:</span>
                    <strong className="text-foreground">{currentProject.entry_path}</strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-muted-foreground block">Dosen Pembimbing 1:</span>
                    <strong className="text-foreground">{currentProject.supervisor_1?.fullName || "-"}</strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-muted-foreground block">Dosen Pembimbing 2:</span>
                    <strong className="text-foreground">{currentProject.supervisor_2?.fullName || "-"}</strong>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#5110f4]/5 border border-[#5110f4]/20 text-xs text-foreground flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-[#5110f4] shrink-0 mt-0.5" />
                <span>
                  Formulir pengajuan topik baru terkunci otomatis oleh <strong>State Machine Guard</strong> karena proyek skripsi Anda sedang aktif berjalan. Lanjutkan progres pada modul tahap aktif di bawah ini:
                </span>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                {currentStatus === "GUIDANCE_PROPOSAL" && (
                  <>
                    <Link
                      href="/mahasiswa/bimbingan"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#5110f4]/30 bg-[#5110f4]/10 text-[#5110f4] text-xs font-bold hover:bg-[#5110f4]/15 transition"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Buku Bimbingan ({approvedPreSemproCount}/4 ACC)</span>
                    </Link>
                    {approvedPreSemproCount >= 4 && (
                      <Link
                        href="/mahasiswa/sempro"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5110f4] text-white text-xs font-bold hover:bg-[#4209cf] transition shadow-sm"
                      >
                        <GitMerge className="w-4 h-4" />
                        <span>Daftar Seminar Proposal (P3)</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    )}
                  </>
                )}

                {currentStatus === "SEMPRO_REGISTERED" && (
                  <Link
                    href="/mahasiswa/sempro"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5110f4] text-white text-xs font-bold hover:bg-[#4209cf] transition shadow-sm"
                  >
                    <GitMerge className="w-4 h-4" />
                    <span>Pantau Jadwal & Persetujuan Sempro</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}

                {currentStatus === "RESEARCH_IN_PROGRESS" && (
                  <>
                    <Link
                      href="/mahasiswa/riset-monitoring"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#5110f4]/30 bg-[#5110f4]/10 text-[#5110f4] text-xs font-bold hover:bg-[#5110f4]/15 transition"
                    >
                      <Clock className="w-4 h-4" />
                      <span>Monitoring Riset (P5)</span>
                    </Link>
                    <Link
                      href="/mahasiswa/sidang"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5110f4] text-white text-xs font-bold hover:bg-[#4209cf] transition shadow-sm"
                    >
                      <Layers className="w-4 h-4" />
                      <span>Pendaftaran Sidang Skripsi (P6)</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </>
                )}

                <Link
                  href="/mahasiswa/dashboard"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-white text-foreground text-xs font-semibold hover:bg-muted transition"
                >
                  <span>Kembali ke Dashboard</span>
                </Link>
              </div>
            </div>
          )}

          {/* KONDISI 2: Pengajuan Topik Sedang Menunggu Validasi (PENDING) */}
          {isSubmissionPending && latestSubmission && (
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-amber-300 shadow-xs space-y-5">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                      Siklus #{latestSubmission.submission_cycle_number} • Menunggu Validasi
                    </span>
                    <h2 className="text-base font-extrabold text-foreground mt-1">
                      Pengajuan Topik Sedang Ditinjau Validator
                    </h2>
                  </div>
                </div>
                <SlaTimerBadge
                  submittedAt={latestSubmission.timestamps.submitted_at}
                  slaDeadlineAt={latestSubmission.timestamps.sla_deadline_at}
                  status={latestSubmission.validation_status.final_decision_status}
                />
              </div>

              <div className="p-4 rounded-xl bg-muted/60 border border-border space-y-2">
                <span className="text-[11px] font-semibold text-muted-foreground block">Judul yang Diajukan:</span>
                <p className="text-sm font-bold text-foreground">{latestSubmission.proposed_title}</p>
                <div className="text-xs text-muted-foreground pt-1">
                  Bidang Keahlian: <strong className="text-foreground">{latestSubmission.research_field?.name}</strong>
                </div>
              </div>

              {/* 2-Supervisor Approval Status (Tanpa Kaprodi) */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-foreground">
                  Status Persetujuan 2 Dosen Pembimbing (Syarat Masuk Bimbingan Proposal):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className={`p-3 rounded-xl border ${statusBadgeStyle(latestSubmission.validation_status.sup1_status)}`}>
                    <div className="text-[10px] font-bold uppercase">1. Calon Dosen Pembimbing 1</div>
                    <div className="font-semibold mt-1 truncate">{latestSubmission.supervisor_1?.fullName}</div>
                    <div className="font-extrabold mt-1">{latestSubmission.validation_status.sup1_status}</div>
                  </div>
                  <div className={`p-3 rounded-xl border ${statusBadgeStyle(latestSubmission.validation_status.sup2_status)}`}>
                    <div className="text-[10px] font-bold uppercase">2. Calon Dosen Pembimbing 2</div>
                    <div className="font-semibold mt-1 truncate">{latestSubmission.supervisor_2?.fullName}</div>
                    <div className="font-extrabold mt-1">{latestSubmission.validation_status.sup2_status}</div>
                  </div>
                </div>
              </div>

              <div className="text-xs text-muted-foreground bg-muted/50 p-3.5 rounded-xl border border-border">
                Pengajuan Anda telah otomatis diteruskan ke dashboard <strong>{latestSubmission.supervisor_1?.fullName}</strong> (Dosen Pembimbing 1) dan <strong>{latestSubmission.supervisor_2?.fullName}</strong> (Dosen Pembimbing 2). Begitu keduanya menyetujui (ACC), status skripsi otomatis beralih ke <strong>Bimbingan Proposal</strong> dan kuota bimbingan masing-masing dosen berkurang 1.
              </div>
            </div>
          )}

          {/* KONDISI 3: Form Pengajuan Topik Baru (Belum punya proyek / Ditolak / Expired Ganti Topik) */}
          {canShowNewTopicForm && (
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-border shadow-xs">
              {currentStatus === "EXPIRED_CHANGE_TOPIC" && (
                <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-sm">Mode Ganti Topik Baru (Batas 2 Semester Terlampaui)</strong>
                    <p className="mt-1">
                      Anda dapat mengajukan topik baru di bawah ini. Sesuai Kontrak KPI K10, timestamp pengajuan topik pertama Anda tetap terjaga permanen (tidak direset).
                    </p>
                  </div>
                </div>
              )}

              {latestSubmission?.validation_status?.final_decision_status === "REJECTED" && (
                <div className="mb-5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block">Pengajuan Siklus #{latestSubmission.submission_cycle_number} Ditolak — Ajukan Siklus #{latestSubmission.submission_cycle_number + 1}</strong>
                    <p className="mt-1">Catatan penolakan: {latestSubmission.rejection_notes || "Perbaiki judul dan proposal sesuai arahan pembimbing."}</p>
                  </div>
                </div>
              )}

              <h2 className="text-base font-bold text-foreground mb-4 flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#5110f4]" />
                Formulir Pengajuan Topik Baru
              </h2>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Tab Pilihan Jalur Inisiasi */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Pilih Jalur Inisiasi Skripsi (BPMN Start Event)
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setEntryPath("REGULER")}
                      disabled={!isEligible}
                      className={`p-3 rounded-xl border text-left text-xs font-semibold transition flex flex-col justify-between ${
                        entryPath === "REGULER"
                          ? "bg-[#5110f4]/10 border-[#5110f4] text-[#5110f4] ring-2 ring-[#5110f4]/20"
                          : "border-border text-foreground hover:bg-muted"
                      }`}
                    >
                      <span className="font-bold">Jalur 1: Reguler</span>
                      <span className="text-[10px] font-normal text-muted-foreground mt-1">
                        Draf Proposal Mandiri &amp; Pilih 2 Pembimbing Sesuai Bidang Minat (&ge; 120 SKS)
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEntryPath("MBKM_RISET")}
                      disabled={!eligibility?.academic_metrics?.is_mbkm_research_completed}
                      className={`p-3 rounded-xl border text-left text-xs font-semibold transition flex flex-col justify-between ${
                        entryPath === "MBKM_RISET"
                          ? "bg-[#5110f4]/10 border-[#5110f4] text-[#5110f4] ring-2 ring-[#5110f4]/20"
                          : "border-border text-foreground hover:bg-muted disabled:opacity-50"
                      }`}
                    >
                      <span className="font-bold">Jalur 2: MBKM Riset</span>
                      <span className="text-[10px] font-normal text-muted-foreground mt-1">
                        Konversi Langsung Hasil Laporan Riset MBKM
                      </span>
                    </button>
                  </div>
                </div>

                {/* Tanggal Diskusi Awal (Khusus Reguler) */}
                {entryPath === "REGULER" && (
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1.5">
                      Tanggal Diskusi Awal Topik Skripsi (Opsional)
                    </label>
                    <input
                      type="date"
                      value={consultationDate}
                      onChange={(e) => setConsultationDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-border bg-white focus:outline-none focus:ring-2 focus:ring-[#5110f4]/25 focus:border-[#5110f4]"
                    />
                  </div>
                )}

                {/* Pilihan 4 Bidang Keahlian (Dinamis dari Database — KK, TPL, NLP, STJ) */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Pilih Bidang Keahlian Skripsi
                  </label>
                  <select
                    value={selectedFieldId}
                    onChange={(e) => {
                      setSelectedFieldId(e.target.value);
                      setProposedSupervisor1Id("");
                      setProposedSupervisor2Id("");
                    }}
                    disabled={!isEligible}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-[#5110f4]/25 focus:border-[#5110f4]"
                    required
                  >
                    <option value="">-- Pilih Bidang Keahlian --</option>
                    {fields.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Pilihan Calon Dosen Pembimbing 1 (Berdasarkan Bidang Minat & Sisa Kuota Aktif) */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5 flex items-center justify-between">
                    <span>Pilih Calon Dosen Pembimbing 1</span>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      {loadingLecturers
                        ? "Memuat daftar dosen..."
                        : `${lecturers.filter((l) => !l.is_quota_full).length} dosen kuota tersedia`}
                    </span>
                  </label>
                  <select
                    value={proposedSupervisor1Id}
                    onChange={(e) => setProposedSupervisor1Id(e.target.value)}
                    disabled={!isEligible || loadingLecturers || lecturers.length === 0}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-[#5110f4]/25 focus:border-[#5110f4] disabled:bg-muted/60"
                    required
                  >
                    <option value="">
                      {loadingLecturers
                        ? "Sedang memuat calon dosen..."
                        : selectedFieldId
                        ? "-- Pilih Calon Dosen Pembimbing 1 pada Bidang Ini --"
                        : "-- Pilih Bidang Keahlian atau Langsung Pilih Dosen --"}
                    </option>
                    {lecturers.map((lec) => {
                      const isPickedAsSup2 = lec.id === proposedSupervisor2Id;
                      const isAdvisor = advisor?.id === lec.id;
                      return (
                        <option
                          key={lec.id}
                          value={lec.id}
                          disabled={lec.is_quota_full || isPickedAsSup2}
                        >
                          {lec.full_name}
                          {isAdvisor ? " [Dosen Wali]" : ""} ({lec.research_field?.code || "Umum"}) —{" "}
                          {lec.is_quota_full
                            ? "✕ KUOTA HABIS (0 Sisa)"
                            : isPickedAsSup2
                            ? "Sudah dipilih sebagai Dospem 2"
                            : `✓ Kuota Tersedia (${lec.supervision_quota} Sisa)`}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Pilihan Calon Dosen Pembimbing 2 (Berdasarkan Bidang Minat & Sisa Kuota Aktif) */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5 flex items-center justify-between">
                    <span>Pilih Calon Dosen Pembimbing 2</span>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      {loadingLecturers
                        ? "Memuat daftar dosen..."
                        : `${lecturers.filter((l) => !l.is_quota_full && l.id !== proposedSupervisor1Id).length} dosen dapat dipilih`}
                    </span>
                  </label>
                  <select
                    value={proposedSupervisor2Id}
                    onChange={(e) => setProposedSupervisor2Id(e.target.value)}
                    disabled={!isEligible || loadingLecturers || lecturers.length === 0}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-[#5110f4]/25 focus:border-[#5110f4] disabled:bg-muted/60"
                    required
                  >
                    <option value="">
                      {loadingLecturers
                        ? "Sedang memuat calon dosen..."
                        : selectedFieldId
                        ? "-- Pilih Calon Dosen Pembimbing 2 pada Bidang Ini --"
                        : "-- Pilih Bidang Keahlian atau Langsung Pilih Dosen --"}
                    </option>
                    {lecturers.map((lec) => {
                      const isPickedAsSup1 = lec.id === proposedSupervisor1Id;
                      const isAdvisor = advisor?.id === lec.id;
                      return (
                        <option
                          key={lec.id}
                          value={lec.id}
                          disabled={lec.is_quota_full || isPickedAsSup1}
                        >
                          {lec.full_name}
                          {isAdvisor ? " [Dosen Wali]" : ""} ({lec.research_field?.code || "Umum"}) —{" "}
                          {lec.is_quota_full
                            ? "✕ KUOTA HABIS (0 Sisa)"
                            : isPickedAsSup1
                            ? "Sudah dipilih sebagai Dospem 1"
                            : `✓ Kuota Tersedia (${lec.supervision_quota} Sisa)`}
                        </option>
                      );
                    })}
                  </select>

                  {lecturers.some((l) => l.is_quota_full) && (
                    <p className="text-[11px] text-amber-900 bg-accent/35 p-2.5 rounded-xl mt-2 border border-amber-300">
                      <strong>Info Kuota:</strong> Dosen dengan sisa kuota 0 otomatis ditandai tidak dapat dipilih. Anda bebas memilih Calon Dospem 1 &amp; 2 yang berbeda sesuai bidang minat (termasuk Dosen Wali bila bidang &amp; kuota sesuai). Kuota keduanya otomatis berkurang 1 saat topik disetujui.
                    </p>
                  )}
                </div>

                {/* Judul Skripsi */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Judul Proposal Skripsi yang Diajukan
                  </label>
                  <textarea
                    value={proposedTitle}
                    onChange={(e) => setProposedTitle(e.target.value)}
                    rows={3}
                    placeholder="Tuliskan judul proposal lengkap dan jelas..."
                    disabled={!isEligible}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-border bg-white focus:outline-none focus:ring-2 focus:ring-[#5110f4]/25 focus:border-[#5110f4]"
                    required
                  />
                </div>

                {/* Upload File PDF Proposal */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Unggah File Draf Proposal (PDF, Maks 15 MB)
                  </label>
                  <div className="border-2 border-dashed border-border rounded-xl p-5 text-center hover:border-[#5110f4]/60 transition bg-muted/40">
                    <UploadCloud className="w-8 h-8 text-[#5110f4]/70 mx-auto mb-2" />
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      disabled={!isEligible}
                      className="hidden"
                      id="pdf-upload"
                    />
                    <label
                      htmlFor="pdf-upload"
                      className="cursor-pointer text-xs font-bold text-[#5110f4] hover:underline block"
                    >
                      {file ? file.name : "Klik di sini untuk memilih berkas PDF"}
                    </label>
                    <span className="text-[10px] text-muted-foreground mt-1 block">
                      Service Task akan memeriksa format PDF dan ukuran berkas secara otomatis saat dikirim.
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !isEligible}
                  className="w-full py-3 px-4 rounded-xl bg-[#5110f4] text-white text-xs font-bold hover:bg-[#4209cf] transition flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
                >
                  {submitting ? "Memvalidasi Format & Menyimpan..." : "Kirim Pengajuan Topik (Aktifkan SLA 3 Hari)"}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Kolom Kanan: Riwayat Pengajuan & SLA Status */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white p-6 rounded-2xl border border-border shadow-xs">
            <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#5110f4]" />
              Riwayat Siklus Pengajuan Topik ({submissions.length})
            </h3>

            {submissions.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">
                Belum ada berkas pengajuan topik yang tercatat.
              </p>
            ) : (
              <div className="space-y-4">
                {submissions.map((sub) => (
                  <div key={sub.id} className="p-4 rounded-xl border border-border bg-muted/40 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-[#5110f4] bg-[#5110f4]/10 px-2 py-0.5 rounded-md">
                        Siklus #{sub.submission_cycle_number}
                      </span>
                      <SlaTimerBadge
                        submittedAt={sub.timestamps.submitted_at}
                        slaDeadlineAt={sub.timestamps.sla_deadline_at}
                        status={sub.validation_status.final_decision_status}
                      />
                    </div>

                    <div className="text-xs font-bold text-foreground leading-snug">
                      {sub.proposed_title}
                    </div>

                    <div className="text-[11px] text-muted-foreground">
                      Bidang: <strong className="text-foreground">{sub.research_field?.name || "-"}</strong>
                    </div>

                    <div className="text-[11px] text-muted-foreground pt-2 border-t border-border space-y-1">
                      <div className="flex items-center justify-between">
                        <span>Dospem 1 ({sub.supervisor_1?.fullName?.split(",")[0]}):</span>
                        <span className={`font-bold px-1.5 py-0.5 rounded border text-[10px] ${statusBadgeStyle(sub.validation_status.sup1_status)}`}>
                          {sub.validation_status.sup1_status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Dospem 2 ({sub.supervisor_2?.fullName?.split(",")[0]}):</span>
                        <span className={`font-bold px-1.5 py-0.5 rounded border text-[10px] ${statusBadgeStyle(sub.validation_status.sup2_status)}`}>
                          {sub.validation_status.sup2_status}
                        </span>
                      </div>
                    </div>

                    {sub.draft_proposal_file_url && (
                      <div className="pt-1">
                        <a
                          href={sub.draft_proposal_file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5110f4] hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Lihat Berkas PDF Proposal
                        </a>
                      </div>
                    )}

                    {sub.rejection_notes && (
                      <div className="mt-2 p-2.5 rounded-lg bg-red-50 text-red-800 text-[11px] border border-red-200">
                        <strong>Catatan Penolakan:</strong> {sub.rejection_notes}
                      </div>
                    )}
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
