"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Calendar,
  MapPin,
  Users,
  User,
  AlertCircle,
  Loader2,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { formatEventResult, formatProjectStatus } from "@/lib/status-labels";

export default function DosenHasilUjianPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"SEMPRO" | "SIDANG">("SEMPRO");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Modal penetapan hasil
  const [resultModal, setResultModal] = useState<any | null>(null);
  const [selectedResult, setSelectedResult] = useState<string>("LULUS_BERSYARAT_REVISI");
  const [resultNotes, setResultNotes] = useState<string>("");

  const fetchExaminerEvents = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("sisri_token");
      if (!token) return;
      const res = await fetch("/api/v1/events?role_scope=examiner", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        const list = data.data.events || [];
        setEvents(list);
        const hasSempro = list.some((e: any) => e.eventType === "SEMPRO");
        const hasSidang = list.some((e: any) => e.eventType === "SIDANG");
        if (!hasSempro && hasSidang) {
          setActiveTab("SIDANG");
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExaminerEvents();
  }, []);

  const handleSaveResult = async () => {
    if (!resultModal) return;
    setActionLoading(resultModal.id);
    setFeedback(null);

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
        setFeedback({ type: "error", message: data.message || "Gagal menyimpan hasil ujian." });
      } else {
        setFeedback({
          type: "success",
          message: `Hasil ujian "${formatEventResult(selectedResult)}" berhasil ditetapkan. Status skripsi: ${formatProjectStatus(data.data?.next_project_status)}.`,
        });
        setResultModal(null);
        setResultNotes("");
        fetchExaminerEvents();
      }
    } catch {
      setFeedback({ type: "error", message: "Terjadi kesalahan jaringan." });
    } finally {
      setActionLoading(null);
    }
  };

  const semproEvents = events.filter((e) => e.eventType === "SEMPRO");
  const sidangEvents = events.filter((e) => e.eventType === "SIDANG");
  const displayedEvents = activeTab === "SEMPRO" ? semproEvents : sidangEvents;

  return (
    <div className="space-y-6">
      {/* Header Ringkas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e4dcf5] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
            Jadwal Menguji & Penetapan Hasil Ujian
          </h1>
          <p className="text-xs text-[#52456b] mt-1">
            Daftar Seminar Proposal dan Sidang Skripsi di mana Anda ditugaskan sebagai Dewan Penguji.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchExaminerEvents}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e4dcf5] bg-white text-xs font-semibold text-[#0a0118] hover:bg-[#f1ecf9] transition self-start"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#5110f4]" />
          Muat Ulang
        </button>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-[#e4dcf5] gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("SEMPRO")}
          className={`py-2.5 px-4 text-xs font-bold border-b-2 transition ${
            activeTab === "SEMPRO"
              ? "border-[#5110f4] text-[#5110f4]"
              : "border-transparent text-[#52456b] hover:text-[#0a0118]"
          }`}
        >
          Seminar Proposal ({semproEvents.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("SIDANG")}
          className={`py-2.5 px-4 text-xs font-bold border-b-2 transition ${
            activeTab === "SIDANG"
              ? "border-[#5110f4] text-[#5110f4]"
              : "border-transparent text-[#52456b] hover:text-[#0a0118]"
          }`}
        >
          Sidang Skripsi ({sidangEvents.length})
        </button>
      </div>

      {/* List Jadwal */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#52456b]">
          <Loader2 className="w-6 h-6 animate-spin text-[#5110f4]" />
          Memuat jadwal menguji...
        </div>
      ) : displayedEvents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#e4dcf5] p-12 text-center space-y-2">
          <p className="text-sm font-bold text-[#0a0118]">
            Belum ada jadwal {activeTab === "SEMPRO" ? "Seminar Proposal" : "Sidang Skripsi"} sebagai Penguji
          </p>
          <p className="text-xs text-[#52456b] max-w-md mx-auto">
            Halaman ini hanya menampilkan jadwal ujian di mana Anda ditugaskan sebagai <strong>Dewan Penguji</strong> (bukan Pembimbing). Untuk melihat jadwal mahasiswa bimbingan Anda beserta nama Dewan Pengujinya, buka menu <strong>Antrean Pembimbing</strong>.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedEvents.map((evt) => {
            const isResultPending = evt.eventResult === "PENDING";
            const activeExaminers = (evt.examiners || []).filter(
              (ex: any) => ex.attendanceStatus !== "ABSENT_REPLACED"
            );

            return (
              <div
                key={evt.id}
                className="bg-white rounded-2xl border border-[#e4dcf5] p-5 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-xs text-[#0a0118] flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#5110f4]" />
                        {evt.thesisProject?.student?.fullName} ({evt.thesisProject?.student?.identityNumber})
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#f1ecf9] text-[#5110f4]">
                        {evt.eventType === "SEMPRO" ? "Seminar Proposal" : "Sidang Skripsi"} #{evt.attemptNumber}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          isResultPending
                            ? "bg-[#f7de50] text-[#0a0118]"
                            : evt.eventResult === "TIDAK_LULUS"
                            ? "bg-red-100 text-red-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {formatEventResult(evt.eventResult)}
                      </span>
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-[#0a0118] leading-snug">
                      {evt.thesisProject?.currentTitle}
                    </h3>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#52456b] pt-1">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#5110f4]" />
                        {evt.scheduledStartAt
                          ? new Date(evt.scheduledStartAt).toLocaleDateString("id-ID", {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Belum terjadwal"}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#5110f4]" />
                        {evt.room?.roomName || "Menunggu ruangan"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-[#52456b] pt-1">
                      <Users className="w-3.5 h-3.5 text-[#5110f4]" />
                      <span>
                        Dewan Penguji:{" "}
                        <strong className="text-[#0a0118]">
                          {activeExaminers.map((ex: any) => ex.lecturer?.fullName).join(", ") || "-"}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* Aksi Penguji */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isResultPending && evt.scheduledStartAt ? (
                      <button
                        type="button"
                        onClick={() => {
                          setResultModal(evt);
                          setSelectedResult("LULUS_BERSYARAT_REVISI");
                          setResultNotes("");
                        }}
                        className="px-4 py-2 rounded-xl bg-[#5110f4] hover:bg-[#4209cf] text-white text-xs font-bold transition flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Tetapkan Hasil Ujian
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {evt.eventResult === "LULUS_BERSYARAT_REVISI" && (
                          <Link
                            href="/dosen/validasi-revisi"
                            className="px-3.5 py-2 rounded-xl bg-[#fde4d9] text-[#0a0118] text-xs font-bold hover:bg-[#f9a380] transition inline-flex items-center gap-1"
                          >
                            Cek Revisi
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                        {evt.eventType === "SIDANG" && evt.eventResult !== "TIDAK_LULUS" && !isResultPending && (
                          <Link
                            href="/dosen/penilaian-sidang"
                            className="px-3.5 py-2 rounded-xl bg-[#5110f4] text-white text-xs font-bold hover:bg-[#4209cf] transition inline-flex items-center gap-1"
                          >
                            Input Nilai Sidang
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Penetapan Hasil */}
      {resultModal && (
        <div className="fixed inset-0 bg-[#0a0118]/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#e4dcf5] shadow-xl space-y-4">
            <h3 className="text-base font-bold text-[#0a0118]">
              Tetapkan Hasil {resultModal.eventType === "SEMPRO" ? "Seminar Proposal" : "Sidang Skripsi"}
            </h3>
            <p className="text-xs text-[#52456b]">
              Mahasiswa: <strong className="text-[#0a0118]">{resultModal.thesisProject?.student?.fullName}</strong>
            </p>

            <div>
              <label className="block text-xs font-bold text-[#0a0118] mb-1.5">
                Keputusan Dewan Penguji
              </label>
              <select
                value={selectedResult}
                onChange={(e) => setSelectedResult(e.target.value)}
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-[#e4dcf5] bg-white text-[#0a0118] focus:outline-none focus:ring-2 focus:ring-[#5110f4]/30"
              >
                <option value="LULUS_TANPA_REVISI">
                  Lulus Tanpa Revisi (Langsung lanjut tahap berikutnya)
                </option>
                <option value="LULUS_BERSYARAT_REVISI">
                  Lulus Bersyarat Revisi (Wajib unggah revisi naskah)
                </option>
                <option value="TIDAK_LULUS">
                  Tidak Lulus (Wajib mengulang ujian)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0a0118] mb-1.5">
                Catatan Berita Acara
              </label>
              <textarea
                value={resultNotes}
                onChange={(e) => setResultNotes(e.target.value)}
                rows={3}
                placeholder="Tuliskan poin revisi atau catatan hasil ujian..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#e4dcf5] text-[#0a0118] focus:outline-none focus:ring-2 focus:ring-[#5110f4]/30"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResultModal(null)}
                className="px-4 py-2 rounded-xl border border-[#e4dcf5] text-xs font-semibold text-[#0a0118] hover:bg-[#f1ecf9]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveResult}
                disabled={actionLoading === resultModal.id}
                className="px-5 py-2 rounded-xl bg-[#5110f4] text-white text-xs font-bold hover:bg-[#4209cf] disabled:opacity-50"
              >
                {actionLoading === resultModal.id ? "Menyimpan..." : "Simpan Keputusan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
