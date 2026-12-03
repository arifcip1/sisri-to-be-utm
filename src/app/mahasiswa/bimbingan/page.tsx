"use client";

import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import GuidanceQuotaCard from "@/components/GuidanceQuotaCard";
import SlaTimerBadge from "@/components/SlaTimerBadge";
import {
  BookOpen,
  Calendar,
  FileText,
  User,
  PlusCircle,
  X,
  Upload,
  CheckCircle,
  AlertTriangle,
  Clock,
  ExternalLink,
  MessageSquare,
  Shield,
  Layers,
} from "lucide-react";

interface GuidanceLog {
  id: string;
  thesisProjectId: string;
  supervisorId: string;
  guidancePhase: string;
  sessionNumber: number;
  guidanceDate: string;
  method: string;
  discussionSummary: string;
  progressFileUrl: string | null;
  validationStatus: string;
  submittedAt: string;
  slaDeadlineAt: string;
  firstDecisionAt: string | null;
  approvedAt: string | null;
  lecturerFeedback: string | null;
  supervisor: {
    id: string;
    fullName: string;
    identityNumber: string;
  };
}

export default function GuidanceLogPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeThesis, setActiveThesis] = useState<any>(null);
  const [logs, setLogs] = useState<GuidanceLog[]>([]);
  const [summary, setSummary] = useState({
    approvedPreSemproCount: 0,
    isSemproEligible: false,
    remainingToSempro: 4,
    approvedResearchCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [phaseFilter, setPhaseFilter] = useState<string>("ALL");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const [supervisorId, setSupervisorId] = useState("");
  const [guidancePhase, setGuidancePhase] = useState("PRE_SEMPRO");
  const [guidanceDate, setGuidanceDate] = useState(new Date().toISOString().split("T")[0]);
  const [method, setMethod] = useState("OFFLINE");
  const [discussionSummary, setDiscussionSummary] = useState("");
  const [progressFile, setProgressFile] = useState<File | null>(null);

  // Selected feedback modal
  const [selectedFeedbackLog, setSelectedFeedbackLog] = useState<GuidanceLog | null>(null);

  useEffect(() => {
    const rawUser = localStorage.getItem("sisri_user");
    if (rawUser) {
      const u = JSON.parse(rawUser);
      setCurrentUser(u);
      fetchGuidanceData();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchGuidanceData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("sisri_token");
      const headers = { Authorization: `Bearer ${token}` };

      // 1. Ambil data bimbingan
      const res = await fetch("/api/v1/guidance-logs", { headers });
      const data = await res.json();

      if (res.ok && data.success) {
        setLogs(data.data.logs);
        setSummary(data.data.summary);
      }

      // 2. Ambil data eligibility & project aktif
      const eligRes = await fetch("/api/v1/siakad/eligibility", { headers });
      const eligData = await eligRes.json();
      if (eligRes.ok && eligData.success && eligData.data.activeThesisProject) {
        setActiveThesis(eligData.data.activeThesisProject);
        if (eligData.data.activeThesisProject.supervisor1Id) {
          setSupervisorId(eligData.data.activeThesisProject.supervisor1Id);
        }
      }
    } catch (err) {
      console.error("Gagal memuat data bimbingan:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFormSuccess(null);

    try {
      const token = localStorage.getItem("sisri_token");
      const formData = new FormData();
      formData.append("supervisor_id", supervisorId);
      formData.append("guidance_phase", guidancePhase);
      formData.append("guidance_date", guidanceDate);
      formData.append("method", method);
      formData.append("discussion_summary", discussionSummary);
      if (progressFile) {
        formData.append("progress_file", progressFile);
      }

      const res = await fetch("/api/v1/guidance-logs", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        setFormError(result.message || "Gagal menyimpan log bimbingan.");
        setSubmitting(false);
        return;
      }

      setFormSuccess("Log bimbingan berhasil dicatat! Timer SLA validasi 2 hari kerja telah aktif.");
      setTimeout(() => {
        setIsModalOpen(false);
        setFormSuccess(null);
        setDiscussionSummary("");
        setProgressFile(null);
        fetchGuidanceData();
      }, 1200);
    } catch (err: any) {
      setFormError(err.message || "Terjadi kesalahan koneksi.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredLogs = logs.filter((l) => {
    if (phaseFilter === "ALL") return true;
    return l.guidancePhase === phaseFilter;
  });

  return (
    <div className="space-y-8">
      {/* Header Title Ringkas */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#e4dcf5] pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
              Buku Catatan Log Bimbingan
            </h1>
            <p className="text-xs text-[#52456b] mt-1">
              Catat setiap sesi bimbingan untuk memenuhi syarat minimal 4 log disetujui sebelum mendaftar Seminar Proposal (batas validasi 2 hari kerja).
            </p>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-3 bg-[#5110f4] hover:bg-[#4209cf] text-white font-semibold text-sm rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 shrink-0"
          >
            <PlusCircle className="w-5 h-5" />
            Catat Sesi Bimbingan
          </button>
        </div>

        {/* Quota Card Syarat Sempro */}
        <GuidanceQuotaCard
          approvedCount={summary.approvedPreSemproCount}
          requiredCount={4}
          projectStatus={activeThesis?.projectStatus}
          onOpenSubmitModal={() => setIsModalOpen(true)}
        />

        {/* Info Dosen Pembimbing & Topik Aktif */}
        {activeThesis && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Judul Skripsi Aktif
                </span>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                  {activeThesis.currentTitle}
                </h2>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-slate-100 text-slate-700">
                    Status: <strong className="font-semibold">{activeThesis.projectStatus}</strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 shrink-0">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#5110f4]/10 text-[#5110f4] flex items-center justify-center font-bold text-sm">
                    P1
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium">Dosen Pembimbing 1</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {activeThesis.supervisor1?.fullName || "Belum Ditetapkan"}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">
                    P2
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium">Dosen Pembimbing 2</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {activeThesis.supervisor2?.fullName || "Belum Ditetapkan"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tabel Riwayat Log Bimbingan */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#f8f5ff] text-[#5110f4] rounded-lg">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Riwayat Catatan Bimbingan</h3>
                <p className="text-xs text-slate-500">
                  Total {logs.length} catatan bimbingan terdaftar dalam sistem
                </p>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setPhaseFilter("ALL")}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  phaseFilter === "ALL"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Semua ({logs.length})
              </button>
              <button
                onClick={() => setPhaseFilter("PRE_SEMPRO")}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  phaseFilter === "PRE_SEMPRO"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Pra-Sempro ({logs.filter((l) => l.guidancePhase === "PRE_SEMPRO").length})
              </button>
              <button
                onClick={() => setPhaseFilter("RESEARCH_AND_PRE_DEFENSE")}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  phaseFilter === "RESEARCH_AND_PRE_DEFENSE"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Pascasempro/Riset ({logs.filter((l) => l.guidancePhase === "RESEARCH_AND_PRE_DEFENSE").length})
              </button>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-500">
              <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-[#5110f4]" />
              Memuat data catatan bimbingan...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <BookOpen className="w-10 h-10 mx-auto mb-3 text-slate-300" />
              <p className="font-semibold text-slate-700">Belum ada catatan log bimbingan</p>
              <p className="text-xs text-slate-500 mt-1">
                Gunakan tombol "Catat Sesi Bimbingan" di atas untuk menambahkan hasil diskusi dengan Dosen Pembimbing.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-200 text-slate-600 font-semibold text-xs">
                    <th className="py-3.5 px-4">Sesi & Fase</th>
                    <th className="py-3.5 px-4">Tanggal & Metode</th>
                    <th className="py-3.5 px-4">Dosen Pembimbing</th>
                    <th className="py-3.5 px-4">Rangkuman Pembahasan</th>
                    <th className="py-3.5 px-4">Draf Berkas</th>
                    <th className="py-3.5 px-4">Status & SLA</th>
                    <th className="py-3.5 px-4 text-center">Catatan Dosen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((log) => {
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-lg bg-[#5110f4]/10 text-[#5110f4] font-bold text-xs flex items-center justify-center">
                              #{log.sessionNumber}
                            </span>
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                log.guidancePhase === "PRE_SEMPRO"
                                  ? "bg-purple-100 text-purple-800"
                                  : "bg-teal-100 text-teal-800"
                              }`}
                            >
                              {log.guidancePhase === "PRE_SEMPRO" ? "Pra-Sempro" : "Riset/Sidang"}
                            </span>
                          </div>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="font-medium text-slate-900">
                            {new Date(log.guidanceDate).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </div>
                          <span className="text-xs text-slate-500 font-semibold uppercase">
                            {log.method === "OFFLINE" ? "Tatap Muka" : "Online"}
                          </span>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="font-semibold text-slate-900">{log.supervisor.fullName}</div>
                          <div className="text-xs text-slate-500">NIP: {log.supervisor.identityNumber}</div>
                        </td>

                        <td className="py-4 px-4 max-w-xs">
                          <p className="line-clamp-2 text-slate-700 text-xs leading-relaxed">
                            {log.discussionSummary}
                          </p>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          {log.progressFileUrl ? (
                            <a
                              href={log.progressFileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#f8f5ff] text-[#5110f4] hover:bg-[#5110f4]/10 text-xs font-semibold transition-colors"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              Lihat PDF
                              <ExternalLink className="w-3 h-3 ml-0.5" />
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400 italic">Tanpa lampiran</span>
                          )}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          {log.validationStatus === "APPROVED" ? (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                                <CheckCircle className="w-3.5 h-3.5" />
                                DISAPROVE (ACC)
                              </span>
                              {log.firstDecisionAt && (
                                <p className="text-[11px] text-slate-500">
                                  Respon:{" "}
                                  {new Date(log.firstDecisionAt).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                  })}
                                </p>
                              )}
                            </div>
                          ) : log.validationStatus === "NEEDS_REVISION" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              PERLU REVISI
                            </span>
                          ) : (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                                <Clock className="w-3.5 h-3.5" />
                                MENUNGGU VALIDASI
                              </span>
                              <div>
                                <SlaTimerBadge
                                  submittedAt={log.submittedAt}
                                  slaDeadlineAt={log.slaDeadlineAt}
                                  status={log.validationStatus}
                                />
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          {log.lecturerFeedback ? (
                            <button
                              onClick={() => setSelectedFeedbackLog(log)}
                              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 mx-auto transition-colors"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-[#5110f4]" />
                              Buka Catatan
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400 italic">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* MODAL INPUT LOG BIMBINGAN */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="p-3 bg-[#5110f4]/10 text-[#5110f4] rounded-xl">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Catat Log Sesi Bimbingan</h3>
                <p className="text-xs text-slate-500">
                  Timer SLA 2 hari kerja otomatis diaktifkan untuk Dosen Pembimbing
                </p>
              </div>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {formError}
              </div>
            )}

            {formSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                {formSuccess}
              </div>
            )}

            <form onSubmit={handleSubmitLog} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Pilih Dosen Pembimbing
                </label>
                <select
                  value={supervisorId}
                  onChange={(e) => setSupervisorId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5110f4] text-slate-800"
                >
                  {activeThesis?.supervisor1 && (
                    <option value={activeThesis.supervisor1.id}>
                      Dosen Pembimbing 1: {activeThesis.supervisor1.fullName}
                    </option>
                  )}
                  {activeThesis?.supervisor2 && (
                    <option value={activeThesis.supervisor2.id}>
                      Dosen Pembimbing 2: {activeThesis.supervisor2.fullName}
                    </option>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Fase Bimbingan
                  </label>
                  <select
                    value={guidancePhase}
                    onChange={(e) => setGuidancePhase(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5110f4] text-slate-800"
                  >
                    <option value="PRE_SEMPRO">Pra-Sempro (Syarat Sempro)</option>
                    <option value="RESEARCH_AND_PRE_DEFENSE">Pascasempro / Riset</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Metode Bimbingan
                  </label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5110f4] text-slate-800"
                  >
                    <option value="OFFLINE">Tatap Muka (Luring di Ruang Dosen)</option>
                    <option value="ONLINE">Daring (Zoom / Google Meet / Email)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Tanggal Bimbingan
                </label>
                <input
                  type="date"
                  value={guidanceDate}
                  onChange={(e) => setGuidanceDate(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5110f4] text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Rangkuman Diskusi & Catatan Progres
                </label>
                <textarea
                  rows={4}
                  value={discussionSummary}
                  onChange={(e) => setDiscussionSummary(e.target.value)}
                  required
                  placeholder="Tuliskan materi yang dibahas, bab yang dikoreksi, dan instruksi perbaikan dari dosen..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5110f4] text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Lampiran Draf Progres (PDF Maks 15MB, Opsional)
                </label>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setProgressFile(e.target.files[0]);
                    }
                  }}
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#f8f5ff] file:text-[#5110f4] hover:file:bg-[#5110f4]/10 cursor-pointer"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-[#5110f4] hover:bg-[#4209cf] text-white text-xs font-bold shadow transition-all disabled:opacity-50"
                >
                  {submitting ? "Menyimpan Log..." : "Kirim Catatan Bimbingan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL LIHAT CATATAN DOSEN */}
      {selectedFeedbackLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setSelectedFeedbackLog(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-[#5110f4]/10 text-[#5110f4] rounded-xl">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Umpan Balik Dosen Pembimbing (Sesi #{selectedFeedbackLog.sessionNumber})
                </h3>
                <p className="text-xs text-slate-500">{selectedFeedbackLog.supervisor.fullName}</p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
              {selectedFeedbackLog.lecturerFeedback}
            </div>

            <div className="mt-5 text-right">
              <button
                onClick={() => setSelectedFeedbackLog(null)}
                className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-900"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

