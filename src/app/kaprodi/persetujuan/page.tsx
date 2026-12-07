"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle,
  XCircle,
  Layers,
  AlertCircle,
  User,
  GitMerge,
  Lock,
} from "lucide-react";

export default function KaprodiPersetujuanPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"SEMPRO" | "SIDANG">("SEMPRO");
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
      const resEvents = await fetch("/api/v1/events", { headers });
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
            "Persetujuan bertahap tersimpan. Jadwal & dewan penguji otomatis dialokasikan.",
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

  const semproEvents = events.filter((e) => e.eventType === "SEMPRO");
  const sidangEvents = events.filter((e) => e.eventType === "SIDANG");
  const filteredEvents = activeTab === "SEMPRO" ? semproEvents : sidangEvents;

  const readySemproCount = semproEvents.filter(
    (e) =>
      e.kaprodiApprovalStatus === "PENDING" &&
      e.sup1ApprovalStatus === "APPROVED" &&
      e.sup2ApprovalStatus === "APPROVED"
  ).length;

  const readySidangCount = sidangEvents.filter(
    (e) =>
      e.kaprodiApprovalStatus === "PENDING" &&
      e.sup1ApprovalStatus === "APPROVED" &&
      e.sup2ApprovalStatus === "APPROVED"
  ).length;

  return (
    <div className="space-y-6">
      <div className="border-b border-[#e4dcf5] pb-4">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
          Persetujuan Bertahap Sempro &amp; Sidang Skripsi
        </h1>
        <p className="text-xs text-[#52456b] mt-1">
          Validasi pendaftaran Seminar Proposal (UC-P1) dan Sidang Skripsi (UC-P2) setelah disetujui oleh Dosen Pembimbing 1 &amp; 2 untuk memicu alokasi jadwal otomatis.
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

      {/* Tabs: Hanya Sempro (UC-P1) & Sidang (UC-P2) */}
      <div className="flex border-b border-border overflow-x-auto gap-2">
        <button
          onClick={() => setActiveTab("SEMPRO")}
          className={`py-3 px-5 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "SEMPRO"
              ? "border-[#5110f4] text-[#5110f4]"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <GitMerge className="w-4 h-4" />
          <span>1. Seminar Proposal ({semproEvents.length})</span>
          {readySemproCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#5110f4] text-white font-bold">
              {readySemproCount} Siap ACC
            </span>
          )}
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
          <span>2. Sidang Skripsi ({sidangEvents.length})</span>
          {readySidangCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#5110f4] text-white font-bold">
              {readySidangCount} Siap ACC
            </span>
          )}
        </button>
      </div>

      {/* List Events (Sempro / Sidang) dengan Guard Persetujuan Bertahap */}
      {loading ? (
        <div className="p-12 text-center text-xs text-muted-foreground">Memuat daftar permohonan...</div>
      ) : filteredEvents.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-border text-center text-xs text-muted-foreground">
          Tidak ada permohonan {activeTab === "SEMPRO" ? "Seminar Proposal" : "Sidang Skripsi"} yang memerlukan tindakan.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEvents.map((evt) => {
            const isKaprodiPending = evt.kaprodiApprovalStatus === "PENDING";
            const isSupervisorsApproved =
              evt.sup1ApprovalStatus === "APPROVED" && evt.sup2ApprovalStatus === "APPROVED";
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
                        Dospem 1:{" "}
                        <strong className="text-foreground">
                          {evt.thesisProject?.supervisor1?.fullName}
                        </strong>{" "}
                        <span
                          className={`font-bold ${
                            evt.sup1ApprovalStatus === "APPROVED"
                              ? "text-emerald-700"
                              : "text-amber-700"
                          }`}
                        >
                          ({evt.sup1ApprovalStatus})
                        </span>
                      </div>
                      <div>
                        Dospem 2:{" "}
                        <strong className="text-foreground">
                          {evt.thesisProject?.supervisor2?.fullName}
                        </strong>{" "}
                        <span
                          className={`font-bold ${
                            evt.sup2ApprovalStatus === "APPROVED"
                              ? "text-emerald-700"
                              : "text-amber-700"
                          }`}
                        >
                          ({evt.sup2ApprovalStatus})
                        </span>
                      </div>
                      <div>
                        Status Kaprodi:{" "}
                        <strong className="text-[#5110f4]">{evt.kaprodiApprovalStatus}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Action buttons (Sequential Guard: Terkunci jika Dospem 1 & 2 belum keduanya APPROVED) */}
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    {isKaprodiPending ? (
                      <>
                        {!isSupervisorsApproved && (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                            <Lock className="w-3.5 h-3.5 text-amber-600" />
                            Menunggu persetujuan Dospem 1 &amp; 2
                          </span>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => handleApprove(evt.id, evt.eventType, "APPROVED")}
                            disabled={actionLoading === evt.id || !isSupervisorsApproved}
                            title={
                              !isSupervisorsApproved
                                ? "Terkunci: Menunggu persetujuan Dospem 1 & 2 terlebih dahulu"
                                : "Setujui dan alokasikan jadwal otomatis"
                            }
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5"
                          >
                            <CheckCircle className="w-4 h-4" />
                            <span>Setujui (ACC Kaprodi)</span>
                          </button>
                          <button
                            onClick={() => handleApprove(evt.id, evt.eventType, "REJECTED")}
                            disabled={actionLoading === evt.id || !isSupervisorsApproved}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Tolak</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                          {evt.kaprodiApprovalStatus === "APPROVED"
                            ? "Disetujui Kaprodi"
                            : `Status: ${evt.kaprodiApprovalStatus}`}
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
                      <span className="text-muted-foreground font-medium block">Waktu Ujian</span>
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
                        {evt.examiners
                          ?.filter((ex: any) => ex.attendanceStatus !== "ABSENT_REPLACED")
                          .map((ex: any) => ex.lecturer?.fullName)
                          .join(", ") || "-"}
                      </strong>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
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
