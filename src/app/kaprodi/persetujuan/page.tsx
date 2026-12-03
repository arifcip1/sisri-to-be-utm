"use client";

import React, { useEffect, useState } from "react";
import SlaTimerBadge from "@/components/SlaTimerBadge";
import {
  CheckCircle,
  XCircle,
  Layers,
  AlertCircle,
  User,
  GitMerge,
  FileText,
} from "lucide-react";

export default function KaprodiPersetujuanPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"TOPIK" | "SEMPRO" | "SIDANG">("TOPIK");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Result Modal State
  const [resultModal, setResultModal] = useState<any | null>(null);
  const [selectedResult, setSelectedResult] = useState<string>("LULUS_TANPA_REVISI");
  const [resultNotes, setResultNotes] = useState<string>("");

  const fetchAll = async () => {
    setLoading(true);
    const token = localStorage.getItem("sisri_token");
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const headers = { Authorization: `Bearer ${token}` };

      const [resTopics, resEvents] = await Promise.all([
        fetch("/api/v1/topics/submissions", { headers }),
        fetch("/api/v1/events", { headers }),
      ]);

      const dataTopics = await resTopics.json();
      if (dataTopics.success) {
        setSubmissions(dataTopics.data.submissions || []);
      }

      const dataEvents = await resEvents.json();
      if (dataEvents.success) {
        setEvents(dataEvents.data.events || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleValidateTopic = async (submissionId: string, status: "APPROVED" | "REJECTED") => {
    setActionLoading(submissionId);
    setFeedback(null);
    const token = localStorage.getItem("sisri_token");

    try {
      const res = await fetch(`/api/v1/topics/${submissionId}/validate`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          notes: status === "REJECTED" ? "Pengajuan topik ditolak oleh Koordinator Program Studi." : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Gagal memproses persetujuan topik." });
      } else {
        setFeedback({
          type: "success",
          message:
            data.data?.current_project_status === "GUIDANCE_PROPOSAL"
              ? "Persetujuan Kaprodi tersimpan! Seluruh validator telah ACC — proyek otomatis masuk tahap GUIDANCE PROPOSAL."
              : "Keputusan Kaprodi terhadap pengajuan topik berhasil disimpan.",
        });
        fetchAll();
      }
    } catch {
      setFeedback({ type: "error", message: "Terjadi kesalahan jaringan." });
    } finally {
      setActionLoading(null);
    }
  };

  const handleApprove = async (eventId: string, type: "SEMPRO" | "SIDANG", status: "APPROVED" | "REJECTED") => {
    setActionLoading(eventId);
    setFeedback(null);
    const token = localStorage.getItem("sisri_token");

    const endpoint =
      type === "SEMPRO"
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
          message:
            data.message ||
            "Persetujuan tersimpan. Jadwal & dewan penguji otomatis dialokasikan jika parallel join selesai.",
        });
        fetchAll();
      }
    } catch {
      setFeedback({ type: "error", message: "Terjadi kesalahan jaringan." });
    } finally {
      setActionLoading(null);
    }
  };

  const handleSaveResult = async () => {
    if (!resultModal) return;
    setActionLoading(resultModal.id);
    const token = localStorage.getItem("sisri_token");

    const endpoint =
      resultModal.eventType === "SEMPRO"
        ? `/api/v1/events/sempro/${resultModal.id}/result`
        : `/api/v1/events/defense/${resultModal.id}/result`;

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          result: selectedResult,
          notes: resultNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Gagal menyimpan hasil keputusan." });
      } else {
        setFeedback({
          type: "success",
          message: `Hasil keputusan ${selectedResult} berhasil disimpan. Transisi status skripsi diperbarui.`,
        });
        setResultModal(null);
        setResultNotes("");
        fetchAll();
      }
    } catch {
      setFeedback({ type: "error", message: "Terjadi kesalahan jaringan." });
    } finally {
      setActionLoading(null);
    }
  };

  const pendingTopicCount = submissions.filter(
    (s) => s.validation_status.final_decision_status === "PENDING" && s.validation_status.kaprodi_status === "PENDING"
  ).length;
  const filteredEvents = events.filter((e) => e.eventType === activeTab);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#e4dcf5] pb-4">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
          Persetujuan Topik, Sempro & Sidang
        </h1>
        <p className="text-xs text-[#52456b] mt-1">
          Kelola persetujuan akhir pengajuan topik mahasiswa serta jadwal Seminar Proposal dan Sidang Skripsi.
        </p>
      </div>

      {/* Feedback alert */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-border overflow-x-auto gap-2">
        <button
          onClick={() => setActiveTab("TOPIK")}
          className={`py-3 px-5 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "TOPIK"
              ? "border-[#5110f4] text-[#5110f4]"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>1. Persetujuan Topik (P1)</span>
          {pendingTopicCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#5110f4] text-white font-bold">
              {pendingTopicCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("SEMPRO")}
          className={`py-3 px-5 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "SEMPRO"
              ? "border-[#5110f4] text-[#5110f4]"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <GitMerge className="w-4 h-4" />
          <span>2. Seminar Proposal ({events.filter((e) => e.eventType === "SEMPRO").length})</span>
        </button>

        <button
          onClick={() => setActiveTab("SIDANG")}
          className={`py-3 px-5 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "SIDANG"
              ? "border-[#5110f4] text-[#5110f4]"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>3. Sidang Skripsi ({events.filter((e) => e.eventType === "SIDANG").length})</span>
        </button>
      </div>

      {/* TAB 1: Persetujuan Topik Skripsi (P1) */}
      {activeTab === "TOPIK" && (
        loading ? (
          <div className="p-12 text-center text-xs text-muted-foreground">Memuat daftar pengajuan topik...</div>
        ) : submissions.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-border text-center text-xs text-muted-foreground">
            Belum ada pengajuan topik skripsi yang masuk.
          </div>
        ) : (
          <div className="space-y-4">
            {submissions.map((sub) => {
              const isKaprodiPending =
                sub.validation_status.final_decision_status === "PENDING" &&
                sub.validation_status.kaprodi_status === "PENDING";

              return (
                <div
                  key={sub.id}
                  className="bg-white rounded-2xl border border-border p-6 shadow-xs hover:border-[#5110f4]/40 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#5110f4]" />
                        {sub.student?.fullName} ({sub.student?.identityNumber})
                      </span>
                      <span className="text-[10px] bg-[#5110f4]/10 text-[#5110f4] font-bold px-2 py-0.5 rounded border border-[#5110f4]/20">
                        Siklus #{sub.submission_cycle_number}
                      </span>
                      <span className="text-[10px] bg-secondary/25 text-foreground font-semibold px-2 py-0.5 rounded">
                        {sub.research_field?.name}
                      </span>
                      <SlaTimerBadge
                        submittedAt={sub.timestamps.submitted_at}
                        slaDeadlineAt={sub.timestamps.sla_deadline_at}
                        status={sub.validation_status.final_decision_status}
                      />
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-foreground leading-snug">
                      {sub.proposed_title}
                    </h3>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <div>
                        Dospem 1: <strong className="text-foreground">{sub.supervisor_1?.fullName}</strong> ({sub.validation_status.sup1_status})
                      </div>
                      <div>
                        Dospem 2: <strong className="text-foreground">{sub.supervisor_2?.fullName}</strong> ({sub.validation_status.sup2_status})
                      </div>
                      <div>
                        Status Kaprodi: <strong className="text-[#5110f4]">{sub.validation_status.kaprodi_status}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isKaprodiPending ? (
                      <>
                        <button
                          onClick={() => handleValidateTopic(sub.id, "APPROVED")}
                          disabled={actionLoading === sub.id}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-50 flex items-center gap-1.5"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Setujui Topik (ACC)</span>
                        </button>
                        <button
                          onClick={() => handleValidateTopic(sub.id, "REJECTED")}
                          disabled={actionLoading === sub.id}
                          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-50 flex items-center gap-1.5"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Tolak</span>
                        </button>
                      </>
                    ) : (
                      <span
                        className={`text-xs font-bold px-3 py-1.5 rounded-full border ${
                          sub.validation_status.final_decision_status === "APPROVED"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : sub.validation_status.kaprodi_status === "APPROVED"
                            ? "bg-[#5110f4]/10 text-[#5110f4] border-[#5110f4]/20"
                            : "bg-red-50 text-red-700 border-red-200"
                        }`}
                      >
                        {sub.validation_status.final_decision_status === "APPROVED"
                          ? "✓ Topik Disetujui Penuh"
                          : sub.validation_status.kaprodi_status === "APPROVED"
                          ? "✓ ACC Kaprodi (Menunggu Dospem)"
                          : `Status: ${sub.validation_status.final_decision_status}`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* TAB 2 & 3: List Events (Sempro / Sidang) */}
      {activeTab !== "TOPIK" && (
        loading ? (
          <div className="p-12 text-center text-xs text-muted-foreground">Memuat daftar permohonan...</div>
        ) : filteredEvents.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-border text-center text-xs text-muted-foreground">
            Tidak ada permohonan {activeTab === "SEMPRO" ? "Seminar Proposal" : "Sidang Skripsi"} yang memerlukan tindakan.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredEvents.map((evt) => {
              const isKaprodiPending = evt.kaprodiApprovalStatus === "PENDING";
              const isScheduled = !!evt.scheduledStartAt;
              const isResultPending = evt.eventResult === "PENDING";

              return (
                <div
                  key={evt.id}
                  className="bg-white rounded-2xl border border-border p-6 shadow-xs hover:border-[#5110f4]/40 transition space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-[#5110f4]" />
                          {evt.thesisProject?.student?.fullName} ({evt.thesisProject?.student?.identityNumber})
                        </span>
                        <span className="text-[10px] bg-[#5110f4]/10 text-[#5110f4] font-bold px-2 py-0.5 rounded border border-[#5110f4]/20">
                          {evt.eventType} • Percobaan #{evt.attemptNumber}
                        </span>
                        <span className="text-[10px] bg-muted text-muted-foreground font-medium px-2 py-0.5 rounded">
                          Terdaftar: {new Date(evt.registeredAt).toLocaleDateString("id-ID")}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-foreground leading-snug">
                        {evt.thesisProject?.currentTitle}
                      </h3>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground pt-1">
                        <div>
                          Dospem 1: <strong className="text-foreground">{evt.thesisProject?.supervisor1?.fullName}</strong> (
                          {evt.sup1ApprovalStatus})
                        </div>
                        <div>
                          Dospem 2: <strong className="text-foreground">{evt.thesisProject?.supervisor2?.fullName}</strong> (
                          {evt.sup2ApprovalStatus})
                        </div>
                        <div>
                          Status Kaprodi: <strong className="text-[#5110f4]">{evt.kaprodiApprovalStatus}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isKaprodiPending ? (
                        <>
                          <button
                            onClick={() => handleApprove(evt.id, evt.eventType, "APPROVED")}
                            disabled={actionLoading === evt.id}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-50 flex items-center gap-1.5"
                          >
                            <CheckCircle className="w-4 h-4" />
                            <span>Setujui (ACC Kaprodi)</span>
                          </button>
                          <button
                            onClick={() => handleApprove(evt.id, evt.eventType, "REJECTED")}
                            disabled={actionLoading === evt.id}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-50 flex items-center gap-1.5"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Tolak</span>
                          </button>
                        </>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                            Disetujui Kaprodi
                          </span>

                          {isScheduled && isResultPending && (
                            <button
                              onClick={() => {
                                setResultModal(evt);
                                setSelectedResult("LULUS_TANPA_REVISI");
                              }}
                              className="px-3.5 py-1.5 bg-[#5110f4] hover:bg-[#4209cf] text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              Tetapkan Hasil
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Scheduled Box if Auto-Scheduled */}
                  {isScheduled && (
                    <div className="p-3.5 rounded-xl bg-muted/60 border border-border grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-muted-foreground font-medium block">Waktu Sidang</span>
                        <strong className="text-foreground">
                          {new Date(evt.scheduledStartAt).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </strong>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-medium block">Ruangan</span>
                        <strong className="text-foreground">{evt.room?.roomName || "Ruang Sidang FT"}</strong>
                      </div>
                      <div>
                        <span className="text-muted-foreground font-medium block">Dewan Penguji</span>
                        <strong className="text-foreground">
                          {evt.examiners?.map((ex: any) => ex.lecturer?.fullName).join(", ") || "-"}
                        </strong>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Modal Penetapan Hasil */}
      {resultModal && (
        <div className="fixed inset-0 bg-[#0a0118]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-border">
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-[#5110f4]" />
              Tetapkan Hasil Keputusan {resultModal.eventType}
            </h3>
            <p className="text-xs text-muted-foreground">
              Mahasiswa: <strong className="text-foreground">{resultModal.thesisProject?.student?.fullName}</strong>
            </p>

            <div>
              <label className="block text-xs font-bold text-foreground uppercase mb-1">
                Keputusan Hasil Evaluasi
              </label>
              <select
                value={selectedResult}
                onChange={(e) => setSelectedResult(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-[#5110f4]/25 text-foreground"
              >
                <option value="LULUS_TANPA_REVISI">
                  LULUS TANPA REVISI (Langsung ke Riset / Nilai)
                </option>
                <option value="LULUS_BERSYARAT_REVISI">
                  LULUS BERSYARAT REVISI (Wajib Unggah Revisi Satu Pintu)
                </option>
                <option value="TIDAK_LULUS">
                  TIDAK LULUS (Ulangi Pelaksanaan Ujian)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground uppercase mb-1">
                Catatan Berita Acara (Opsional)
              </label>
              <textarea
                value={resultNotes}
                onChange={(e) => setResultNotes(e.target.value)}
                rows={3}
                placeholder="Tuliskan catatan perbaikan atau rekomendasi penguji..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-[#5110f4]/25"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setResultModal(null)}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted"
              >
                Batal
              </button>
              <button
                onClick={handleSaveResult}
                disabled={actionLoading === resultModal.id}
                className="px-5 py-2 rounded-xl bg-[#5110f4] text-white text-xs font-bold hover:bg-[#4209cf] disabled:opacity-50"
              >
                Simpan Keputusan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
