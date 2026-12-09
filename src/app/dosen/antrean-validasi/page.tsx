"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import SlaTimerBadge from "@/components/SlaTimerBadge";
import {
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  Layers,
  AlertTriangle,
  User,
  BookOpen,
  Calendar,
  ExternalLink,
  MessageSquare,
  GitMerge,
  Sparkles,
} from "lucide-react";

export default function AntreanValidasiDosenPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"TOPIK" | "BIMBINGAN" | "SEMPRO_SIDANG" | "RISET">("TOPIK");
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [quotaInfo, setQuotaInfo] = useState<{
    supervision_quota: number;
    active_supervisions_count: number;
    research_field?: { code: string; name: string } | null;
    is_quota_full: boolean;
  } | null>(null);
  const [guidanceLogs, setGuidanceLogs] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Modals
  const [rejectionModal, setRejectionModal] = useState<{ id: string; title: string } | null>(null);
  const [rejectionNotes, setRejectionNotes] = useState("");

  const [guidanceModal, setGuidanceModal] = useState<{
    log: any;
    decision: "APPROVED" | "NEEDS_REVISION";
  } | null>(null);
  const [guidanceFeedback, setGuidanceFeedback] = useState("");

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const fetchData = async () => {
    setLoading(true);
    const token = localStorage.getItem("sisri_token");
    if (!token) {
      router.push("/login");
      return;
    }

    try {
      const headers = { Authorization: `Bearer ${token}` };

      // 1. Fetch Topics & Projects (cache: no-store agar sisa kuota & jumlah bimbingan aktif selalu terbaru)
      const resTopics = await fetch("/api/v1/topics/submissions", { headers, cache: "no-store" });
      const dataTopics = await resTopics.json();
      if (dataTopics.success) {
        setSubmissions(dataTopics.data.submissions || []);
        setProjects(dataTopics.data.projects || []);
        if (dataTopics.data.lecturer_quota_summary) {
          setQuotaInfo(dataTopics.data.lecturer_quota_summary);
        }
      }

      // 2. Fetch Guidance Logs
      const resGuidance = await fetch("/api/v1/guidance-logs", { headers, cache: "no-store" });
      const dataGuidance = await resGuidance.json();
      if (dataGuidance.success) {
        setGuidanceLogs(dataGuidance.data.logs);
      }

      // 3. Fetch Academic Events khusus di mana dosen ini adalah Pembimbing (Sup 1 / Sup 2)
      const resEvents = await fetch("/api/v1/events?role_scope=supervisor", { headers, cache: "no-store" });
      const dataEvents = await resEvents.json();
      if (dataEvents.success) {
        setEvents(dataEvents.data.events);
      }
    } catch (err) {
      console.error("Gagal memuat antrean validasi:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const raw = localStorage.getItem("sisri_user");
    if (raw) {
      setCurrentUser(JSON.parse(raw));
    }
    fetchData();
  }, [router]);

  const handleValidateTopic = async (submissionId: string, status: "APPROVED" | "REJECTED", notes?: string) => {
    setActionLoading(submissionId);
    setFeedback(null);
    const token = localStorage.getItem("sisri_token");
    if (!token) return;

    try {
      const res = await fetch(`/api/v1/topics/${submissionId}/validate`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, notes }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Gagal memproses validasi topik." });
      } else {
        setFeedback({
          type: "success",
          message:
            data.message ||
            `Pengajuan topik berhasil di-${status === "APPROVED" ? "Setujui" : "Tolak"}.`,
        });
        setRejectionModal(null);
        setRejectionNotes("");
        fetchData();
      }
    } catch (err: any) {
      setFeedback({ type: "error", message: "Terjadi kesalahan jaringan." });
    } finally {
      setActionLoading(null);
    }
  };

  const handleValidateGuidanceLog = async () => {
    if (!guidanceModal) return;
    const { log, decision } = guidanceModal;

    setActionLoading(log.id);
    setFeedback(null);
    const token = localStorage.getItem("sisri_token");
    if (!token) return;

    try {
      const res = await fetch(`/api/v1/guidance-logs/${log.id}/validate`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          decision,
          notes: guidanceFeedback,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Gagal memvalidasi log bimbingan." });
      } else {
        setFeedback({
          type: "success",
          message: `Log bimbingan Sesi #${log.sessionNumber} berhasil ${
            decision === "APPROVED" ? "Disetujui (ACC)" : "Diminta Revisi"
          }. Timestamp K2 (first_decision_at) terkunci permanen.`,
        });
        setGuidanceModal(null);
        setGuidanceFeedback("");
        fetchData();
      }
    } catch (err: any) {
      setFeedback({ type: "error", message: "Terjadi kesalahan jaringan." });
    } finally {
      setActionLoading(null);
    }
  };

  const handleApproveEvent = async (eventId: string, eventType: string, status: "APPROVED" | "REJECTED") => {
    setActionLoading(eventId);
    setFeedback(null);
    const token = localStorage.getItem("sisri_token");
    const endpoint =
      eventType === "SEMPRO"
        ? `/api/v1/events/sempro/${eventId}/approve`
        : `/api/v1/events/defense/${eventId}/approve`;

    try {
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Gagal memproses persetujuan." });
      } else {
        setFeedback({
          type: "success",
          message: data.message || "Persetujuan berhasil dicatat. Status persetujuan bertahap diperbarui.",
        });
        fetchData();
      }
    } catch (err: any) {
      setFeedback({ type: "error", message: "Terjadi kesalahan jaringan." });
    } finally {
      setActionLoading(null);
    }
  };

  const handleValidateResearch = async (projectId: string) => {
    setActionLoading(projectId);
    setFeedback(null);
    const token = localStorage.getItem("sisri_token");

    try {
      const res = await fetch(`/api/v1/projects/${projectId}/validate-research`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Gagal memvalidasi riset." });
      } else {
        setFeedback({
          type: "success",
          message: "Kelayakan hasil penelitian mahasiswa berhasil divalidasi.",
        });
        fetchData();
      }
    } catch (err: any) {
      setFeedback({ type: "error", message: "Terjadi kesalahan jaringan." });
    } finally {
      setActionLoading(null);
    }
  };

  const getMyTopicStatus = (sub: any) => {
    if (!currentUser) return "PENDING";
    if (sub.supervisor_1?.id === currentUser.id) return sub.validation_status.sup1_status;
    if (sub.supervisor_2?.id === currentUser.id) return sub.validation_status.sup2_status;
    return sub.validation_status.final_decision_status;
  };

  const pendingTopicsCount = submissions.filter(
    (s) => s.validation_status.final_decision_status === "PENDING" && getMyTopicStatus(s) === "PENDING"
  ).length;
  const pendingGuidanceCount = guidanceLogs.filter((l) => l.validationStatus === "PENDING").length;
  const pendingEventsCount = events.filter((evt) => {
    if (!currentUser) return false;
    const isSup1 = evt.thesisProject?.supervisor1Id === currentUser.id;
    const isSup2 = evt.thesisProject?.supervisor2Id === currentUser.id;
    if (isSup1 && evt.sup1ApprovalStatus === "PENDING") return true;
    if (isSup2 && evt.sup2ApprovalStatus === "PENDING") return true;
    return false;
  }).length;
  const researchProjects = projects.filter((p) => p.projectStatus === "RESEARCH_IN_PROGRESS");
  const pendingResearchCount = researchProjects.filter((proj) => {
    if (!currentUser) return false;
    const isSup1 = proj.supervisor1Id === currentUser.id;
    const isSup2 = proj.supervisor2Id === currentUser.id;
    if (isSup1 && !proj.researchValidatedBySup1At) return true;
    if (isSup2 && !proj.researchValidatedBySup2At) return true;
    return false;
  }).length;

  return (
    <div className="space-y-6">
      {/* Header Ringkas + Info Kuota Bimbingan Dosen (Read-Only) */}
      <div className="border-b border-[#e4dcf5] pb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
            Antrean Validasi Dosen Pembimbing
          </h1>
          <p className="text-xs text-[#52456b] mt-1">
            Validasi pengajuan topik, log bimbingan, persetujuan Sempro/Sidang, dan kelayakan riset mahasiswa bimbingan Anda.
          </p>
        </div>

        {quotaInfo && (
          <div className="bg-white border border-[#e4dcf5] rounded-2xl px-4 py-3 flex flex-wrap items-center gap-4 shrink-0">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#52456b] block">
                Sisa Kuota Bimbingan
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className={`text-lg font-black leading-none ${
                    quotaInfo.is_quota_full ? "text-red-600" : "text-[#5110f4]"
                  }`}
                >
                  {quotaInfo.supervision_quota}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    quotaInfo.is_quota_full
                      ? "bg-red-50 text-red-700 border-red-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  }`}
                >
                  {quotaInfo.is_quota_full ? "Kuota Penuh" : "Tersedia"}
                </span>
              </div>
            </div>

            <div className="h-8 w-px bg-[#e4dcf5] hidden sm:block" />

            <div className="text-[11px] text-[#52456b] space-y-0.5">
              <div>
                Bimbingan Aktif:{" "}
                <strong className="text-[#0a0118]">{quotaInfo.active_supervisions_count} Mhs</strong>
                {quotaInfo.research_field?.code && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#f1ecf9] text-[#5110f4] font-bold text-[10px]">
                    {quotaInfo.research_field.code}
                  </span>
                )}
              </div>
              <div className="text-[10px] text-[#52456b]">
                Berkurang otomatis saat topik ACC • Diatur Admin Prodi
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tabs dengan Badge Notifikasi Angka di Setiap Tab */}
      <div className="flex border-b border-slate-200 overflow-x-auto gap-2">
        <button
          onClick={() => setActiveTab("TOPIK")}
          className={`py-2.5 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "TOPIK"
              ? "border-[#5110f4] text-[#5110f4]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>1. Validasi Topik (SLA 3 Hari)</span>
          {pendingTopicsCount > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 inline-flex items-center justify-center rounded-full text-[10px] bg-[#5110f4] text-white font-extrabold">
              {pendingTopicsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("BIMBINGAN")}
          className={`py-2.5 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "BIMBINGAN"
              ? "border-[#5110f4] text-[#5110f4]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>2. Log Bimbingan (SLA 2 Hari)</span>
          {pendingGuidanceCount > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 inline-flex items-center justify-center rounded-full text-[10px] bg-[#5110f4] text-white font-extrabold">
              {pendingGuidanceCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("SEMPRO_SIDANG")}
          className={`py-2.5 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "SEMPRO_SIDANG"
              ? "border-[#5110f4] text-[#5110f4]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>3. Persetujuan Sempro &amp; Sidang</span>
          {pendingEventsCount > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 inline-flex items-center justify-center rounded-full text-[10px] bg-[#5110f4] text-white font-extrabold">
              {pendingEventsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("RISET")}
          className={`py-2.5 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "RISET"
              ? "border-[#5110f4] text-[#5110f4]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <CheckCircle className="w-4 h-4" />
          <span>4. Validasi Riset Pra-Sidang</span>
          {pendingResearchCount > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 inline-flex items-center justify-center rounded-full text-[10px] bg-[#5110f4] text-white font-extrabold">
              {pendingResearchCount}
            </span>
          )}
        </button>
      </div>

      {/* Feedback banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Tab 1: Validasi Topik */}
      {activeTab === "TOPIK" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Daftar Tugas Pengajuan Topik Skripsi Masuk
            </span>
            <span className="text-[11px] text-slate-500">
              Total: {submissions.length} Berkas
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-xs text-slate-500">Memuat antrean tugas...</div>
          ) : submissions.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Tidak ada pengajuan topik yang memerlukan tindakan Anda saat ini.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {submissions.map((sub) => {
                const isPending = sub.validation_status.final_decision_status === "PENDING";
                const isSup1 = sub.supervisor_1?.id === currentUser?.id;
                const isSup2 = sub.supervisor_2?.id === currentUser?.id;
                const myStatus = getMyTopicStatus(sub);
                const canAct = isPending && myStatus === "PENDING";

                return (
                  <div key={sub.id} className="p-5 hover:bg-muted/40 transition flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-[#5110f4]" />
                          {sub.student?.fullName} ({sub.student?.identityNumber})
                        </span>
                        <span className="text-[10px] bg-[#5110f4]/10 text-[#5110f4] px-2 py-0.5 rounded border border-[#5110f4]/20 font-bold">
                          Peran Anda: {isSup1 ? "Dosen Pembimbing 1" : isSup2 ? "Dosen Pembimbing 2" : "Dosen"}
                        </span>
                        <span className="text-[10px] bg-muted px-2 py-0.5 rounded border border-border font-medium">
                          Siklus #{sub.submission_cycle_number}
                        </span>
                        <span className="text-[10px] bg-secondary/20 text-foreground px-2 py-0.5 rounded border border-secondary/40 font-medium">
                          {sub.research_field?.name}
                        </span>
                        <SlaTimerBadge
                          submittedAt={sub.timestamps.submitted_at}
                          slaDeadlineAt={sub.timestamps.sla_deadline_at}
                          status={sub.validation_status.final_decision_status}
                        />
                      </div>

                      <div className="text-sm font-semibold text-foreground leading-snug">
                        {sub.proposed_title}
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                        <div>
                          Dosen Pembimbing 1: <strong className="text-foreground">{sub.supervisor_1?.fullName}</strong> ({sub.validation_status.sup1_status})
                        </div>
                        <div>
                          Dosen Pembimbing 2: <strong className="text-foreground">{sub.supervisor_2?.fullName}</strong> ({sub.validation_status.sup2_status})
                        </div>
                      </div>

                      {sub.draft_proposal_file_url && (
                        <div className="pt-1">
                          <a
                            href={sub.draft_proposal_file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-[#5110f4] font-semibold hover:underline"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Lihat Berkas Draf Proposal (PDF)</span>
                          </a>
                        </div>
                      )}
                    </div>

                    {canAct ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleValidateTopic(sub.id, "APPROVED")}
                          disabled={actionLoading === sub.id}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-60 shadow-sm"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Setujui (ACC)</span>
                        </button>
                        <button
                          onClick={() => setRejectionModal({ id: sub.id, title: sub.proposed_title })}
                          disabled={actionLoading === sub.id}
                          className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-60 shadow-sm"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Tolak</span>
                        </button>
                      </div>
                    ) : (
                      <div className="text-right shrink-0">
                        {isPending && myStatus === "APPROVED" ? (
                          <span className="inline-block text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            ✓ Anda Sudah ACC (Menunggu Validator Lain)
                          </span>
                        ) : (
                          <span
                            className={`inline-block text-xs font-bold px-3 py-1 rounded-full border ${
                              sub.validation_status.final_decision_status === "APPROVED"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }`}
                          >
                            Keputusan Akhir: {sub.validation_status.final_decision_status}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Log Bimbingan Mahasiswa */}
      {activeTab === "BIMBINGAN" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Antrean Validasi Log Bimbingan Mahasiswa (SLA 2 Hari Kerja)
            </span>
            <span className="text-[11px] text-slate-500">
              Total: {guidanceLogs.length} Catatan
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-xs text-slate-500">Memuat antrean bimbingan...</div>
          ) : guidanceLogs.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Tidak ada catatan log bimbingan yang menunggu validasi Anda.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {guidanceLogs.map((log) => {
                const isPending = log.validationStatus === "PENDING";
                return (
                  <div key={log.id} className="p-5 hover:bg-slate-50/60 transition flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-[#5110f4]" />
                          {log.thesisProject?.student?.fullName} ({log.thesisProject?.student?.identityNumber})
                        </span>
                        <span className="text-[10px] bg-[#5110f4]/10 text-[#5110f4] px-2 py-0.5 rounded font-bold">
                          Sesi #{log.sessionNumber}
                        </span>
                        <span className="text-[10px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded border border-purple-200 font-medium">
                          {log.guidancePhase === "PRE_SEMPRO" ? "Pra-Sempro" : "Riset/Sidang"}
                        </span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-medium">
                          {log.method === "OFFLINE" ? "Tatap Muka" : "Online"}
                        </span>
                        {isPending && (
                          <SlaTimerBadge
                            submittedAt={log.submittedAt}
                            slaDeadlineAt={log.slaDeadlineAt}
                            status={log.validationStatus}
                          />
                        )}
                      </div>

                      <div className="text-xs text-slate-600 font-medium">
                        Judul Skripsi: <strong className="text-slate-800">{log.thesisProject?.currentTitle}</strong>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed">
                        <p className="font-semibold text-slate-900 mb-1">Rangkuman Diskusi Mahasiswa:</p>
                        {log.discussionSummary}
                      </div>

                      {log.progressFileUrl && (
                        <div>
                          <a
                            href={log.progressFileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-[#5110f4] font-semibold hover:underline"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Lihat Berkas Draf Progres (PDF)</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}

                      {log.lecturerFeedback && (
                        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                          <strong>Catatan Dosen:</strong> {log.lecturerFeedback}
                        </div>
                      )}
                    </div>

                    {isPending ? (
                      <div className="flex flex-col sm:flex-row items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            setGuidanceModal({ log, decision: "APPROVED" });
                            setGuidanceFeedback("Catatan dan progres bimbingan disetujui. Lanjutkan ke tahap berikutnya.");
                          }}
                          disabled={actionLoading === log.id}
                          className="w-full sm:w-auto px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-60 shadow-sm"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Setujui (ACC)</span>
                        </button>
                        <button
                          onClick={() => {
                            setGuidanceModal({ log, decision: "NEEDS_REVISION" });
                            setGuidanceFeedback("");
                          }}
                          disabled={actionLoading === log.id}
                          className="w-full sm:w-auto px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-60 shadow-sm"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Minta Revisi</span>
                        </button>
                      </div>
                    ) : (
                      <div className="text-right shrink-0">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                            log.validationStatus === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {log.validationStatus === "APPROVED" ? "DISETUJUI (ACC)" : "PERLU REVISI"}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Persetujuan Sempro & Sidang (Fase 4) */}
      {activeTab === "SEMPRO_SIDANG" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Antrean Permohonan Persetujuan Sempro & Sidang
            </span>
            <span className="text-[11px] text-slate-500">Total {events.length} Kegiatan</span>
          </div>

          {events.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Tidak ada permohonan Sempro atau Sidang yang menunggu persetujuan Anda.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {events.map((evt) => {
                const isSup1 = evt.thesisProject?.supervisor1Id === currentUser?.id;
                const isSup2 = evt.thesisProject?.supervisor2Id === currentUser?.id;
                const myStatus = isSup1
                  ? evt.sup1ApprovalStatus
                  : isSup2
                  ? evt.sup2ApprovalStatus
                  : "NOT_SUPERVISOR";

                return (
                  <div key={evt.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900">
                          {evt.thesisProject?.student?.fullName} ({evt.thesisProject?.student?.identityNumber})
                        </span>
                        <span className="text-[10px] font-bold bg-[#f8f5ff] text-[#5110f4] px-2 py-0.5 rounded border border-[#5110f4]/25">
                          {evt.eventType} #{evt.attemptNumber}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 font-semibold">{evt.thesisProject?.currentTitle}</p>
                      <div className="text-[11px] text-slate-500">
                        Peran Anda: <strong>{isSup1 ? "Dosen Pembimbing 1" : isSup2 ? "Dosen Pembimbing 2" : "Dosen"}</strong> • Status Anda: <strong className="text-[#5110f4]">{myStatus}</strong>
                      </div>
                      {evt.scheduledStartAt && (
                        <div className="mt-2 p-2.5 rounded-xl bg-[#f8f5ff] border border-[#e4dcf5] text-[11px] text-[#0a0118] flex flex-wrap gap-x-4 gap-y-1">
                          <span>
                            Jadwal:{" "}
                            <strong>
                              {new Date(evt.scheduledStartAt).toLocaleDateString("id-ID", {
                                weekday: "short",
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </strong>{" "}
                            • {evt.room?.roomName || "Ruang Sidang"}
                          </span>
                          <span>
                            Dewan Penguji:{" "}
                            <strong>
                              {(evt.examiners || [])
                                .filter((ex: any) => ex.attendanceStatus !== "ABSENT_REPLACED")
                                .map((ex: any) => ex.lecturer?.fullName)
                                .join(", ") || "-"}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>

                    {myStatus === "PENDING" ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleApproveEvent(evt.id, evt.eventType, "APPROVED")}
                          disabled={actionLoading === evt.id}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition"
                        >
                          <CheckCircle className="w-3.5 h-3.5 inline mr-1" />
                          Setujui ({evt.eventType})
                        </button>
                        <button
                          onClick={() => handleApproveEvent(evt.id, evt.eventType, "REJECTED")}
                          disabled={actionLoading === evt.id}
                          className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-xs transition"
                        >
                          Tolak
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {myStatus}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Validasi Riset Pra-Sidang (Fase 4 — Khusus proyek RESEARCH_IN_PROGRESS) */}
      {activeTab === "RISET" && (
        <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border bg-muted/50 flex items-center justify-between">
            <span className="text-xs font-bold text-foreground">
              Validasi Kelayakan Hasil Penelitian Mahasiswa (Syarat Pendaftaran Sidang)
            </span>
            <span className="text-[11px] text-muted-foreground">
              Total: {researchProjects.length} Mahasiswa Riset Aktif
            </span>
          </div>

          {researchProjects.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              Belum ada mahasiswa bimbingan Anda yang berada pada tahap Penelitian Riset (RESEARCH_IN_PROGRESS).
            </div>
          ) : (
            <div className="divide-y divide-border text-xs">
              {researchProjects.map((proj) => {
                const isSup1 = proj.supervisor1Id === currentUser?.id;
                const isSup2 = proj.supervisor2Id === currentUser?.id;
                const alreadyValidatedByMe = isSup1
                  ? !!proj.researchValidatedBySup1At
                  : isSup2
                  ? !!proj.researchValidatedBySup2At
                  : false;

                return (
                  <div key={proj.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-foreground">
                          {proj.student?.fullName} ({proj.student?.identityNumber})
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#5110f4]/10 text-[#5110f4] font-bold">
                          {proj.researchField?.name}
                        </span>
                      </div>
                      <p className="text-foreground font-semibold">{proj.currentTitle}</p>
                      <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                        <span>
                          Validasi Dospem 1:{" "}
                          <strong className={proj.researchValidatedBySup1At ? "text-emerald-600" : "text-amber-600"}>
                            {proj.researchValidatedBySup1At ? "✓ ACC" : "Menunggu"}
                          </strong>
                        </span>
                        <span>
                          Validasi Dospem 2:{" "}
                          <strong className={proj.researchValidatedBySup2At ? "text-emerald-600" : "text-amber-600"}>
                            {proj.researchValidatedBySup2At ? "✓ ACC" : "Menunggu"}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {alreadyValidatedByMe ? (
                      <span className="px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold shrink-0">
                        ✓ Sudah Anda Validasi
                      </span>
                    ) : (
                      <button
                        onClick={() => handleValidateResearch(proj.id)}
                        disabled={actionLoading === proj.id}
                        className="px-4 py-2 bg-[#5110f4] hover:bg-[#4209cf] text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Validasi Kelayakan Riset
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Rejection Modal */}
      {rejectionModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-sm font-bold text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              Tolak Pengajuan Topik Skripsi
            </h3>
            <p className="text-xs text-slate-600 line-clamp-2">
              Judul: <strong>{rejectionModal.title}</strong>
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Alasan / Catatan Perbaikan untuk Mahasiswa (Wajib)
              </label>
              <textarea
                value={rejectionNotes}
                onChange={(e) => setRejectionNotes(e.target.value)}
                placeholder="Tuliskan alasan penolakan dan poin-poin yang perlu diperbaiki..."
                rows={4}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setRejectionModal(null)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-300 text-xs font-medium hover:bg-slate-50 transition"
              >
                Batal
              </button>
              <button
                onClick={() => handleValidateTopic(rejectionModal.id, "REJECTED", rejectionNotes)}
                disabled={!rejectionNotes.trim()}
                className="px-4 py-1.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition disabled:opacity-50"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guidance Modal */}
      {guidanceModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {guidanceModal.decision === "APPROVED" ? "Setujui (ACC) Log Bimbingan" : "Minta Revisi Log Bimbingan"}
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase mb-1">
                Catatan Dosen untuk Mahasiswa
              </label>
              <textarea
                value={guidanceFeedback}
                onChange={(e) => setGuidanceFeedback(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5110f4] text-slate-800"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setGuidanceModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={handleValidateGuidanceLog}
                className="px-5 py-2 rounded-xl bg-[#5110f4] text-white text-xs font-bold hover:bg-[#4209cf]"
              >
                Konfirmasi Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
