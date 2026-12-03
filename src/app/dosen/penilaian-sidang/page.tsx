"use client";

import React, { useState, useEffect } from "react";
import {
  Award,
  Calculator,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  Loader2,
  Layers,
  Save,
  RefreshCw,
  Users,
} from "lucide-react";

export default function PenilaianSidangPage() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [defenseEvents, setDefenseEvents] = useState<any[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [eventDetails, setEventDetails] = useState<any>(null);

  // 4 Form fields
  const [presentationScore, setPresentationScore] = useState<number>(85);
  const [masteryScore, setMasteryScore] = useState<number>(85);
  const [methodologyScore, setMethodologyScore] = useState<number>(85);
  const [writingScore, setWritingScore] = useState<number>(85);

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("sisri_token");
      const res = await fetch("/api/v1/events?event_type=SIDANG&role_scope=examiner", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      const allEvents = data.data?.events || [];
      const defenses = allEvents.filter((e: any) => e.eventType === "SIDANG");
      setDefenseEvents(defenses);

      if (defenses.length > 0 && !selectedEventId) {
        setSelectedEventId(defenses[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEventScores = async (eventId: string) => {
    if (!eventId) return;
    try {
      const token = localStorage.getItem("sisri_token");
      const res = await fetch(`/api/v1/assessments/${eventId}/scores`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (res.ok) {
        setEventDetails(data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      fetchEventScores(selectedEventId);
    }
  }, [selectedEventId]);

  // Kalkulasi bobot individu realtime
  const individualWeighted = Number(
    (
      0.2 * Number(presentationScore || 0) +
      0.3 * Number(masteryScore || 0) +
      0.3 * Number(methodologyScore || 0) +
      0.2 * Number(writingScore || 0)
    ).toFixed(2)
  );

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId) return;

    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const token = localStorage.getItem("sisri_token");
      const res = await fetch(`/api/v1/assessments/${selectedEventId}/scores`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          presentation_score: Number(presentationScore),
          mastery_score: Number(masteryScore),
          methodology_and_result_score: Number(methodologyScore),
          writing_standard_score: Number(writingScore),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Gagal menyimpan nilai sidang.");
      }

      setSuccessMsg(
        data.message ||
          `Nilai berhasil disimpan! Nilai tertimbang Anda: ${data.data?.individual_weighted_score}.`
      );
      await fetchEventScores(selectedEventId);
    } catch (err: any) {
      setErrorMsg(err.message || "Terjadi kesalahan sistem saat menyimpan nilai.");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedEventObj = defenseEvents.find((e) => e.id === selectedEventId);

  return (
    <div className="space-y-6">
      {/* Header Ringkas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e4dcf5] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
            Penilaian Sidang Skripsi
          </h1>
          <p className="text-xs text-[#52456b] mt-1">
            Input 4 komponen nilai sidang. Nilai akhir baru ditetapkan untuk pengesahan Kajur setelah seluruh Dewan Penguji selesai memberi nilai.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchEvents}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e4dcf5] bg-white text-xs font-semibold text-[#0a0118] hover:bg-[#f1ecf9] transition self-start"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#5110f4]" />
          Muat Ulang
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Input Nilai 4 Komponen */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Input Skor Komponen Evaluator
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rentang nilai 0 - 100 untuk setiap kriteria evaluasi akademik.
                </p>
              </div>
              <div className="px-3 py-1 rounded-full text-xs font-bold bg-[#f8f5ff] text-[#5110f4] border border-[#5110f4]/25 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-[#5110f4]" />
                Live Weighted: {individualWeighted}
              </div>
            </div>

            {/* Selector Mahasiswa Sidang */}
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Pilih Mahasiswa & Sidang Skripsi:
              </label>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#e4dcf5] focus:outline-none focus:ring-2 focus:ring-[#5110f4]/30 text-[#0a0118] font-medium bg-white"
              >
                {defenseEvents.length === 0 ? (
                  <option value="">Tidak ada jadwal Sidang Skripsi yang Anda uji</option>
                ) : (
                  defenseEvents.map((evt) => (
                    <option key={evt.id} value={evt.id}>
                      {evt.thesisProject?.student?.fullName || "Mahasiswa"} ({evt.thesisProject?.student?.identityNumber}) — {evt.thesisProject?.currentTitle?.substring(0, 50)}...
                    </option>
                  ))
                )}
              </select>
            </div>

            {errorMsg && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2 text-xs font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl flex items-center gap-2 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Form Input 4 Nilai */}
            <form onSubmit={handleSubmitScore} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Presentasi */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="font-bold text-xs text-slate-800">
                      1. Kemampuan Presentasi
                    </label>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5110f4]/10 text-[#5110f4]">
                      Bobot 20%
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={presentationScore}
                    onChange={(e) => setPresentationScore(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-bold rounded-lg border border-slate-300 bg-white text-slate-800 focus:ring-2 focus:ring-[#5110f4]"
                  />
                  <span className="text-[10px] text-slate-500 block">
                    Kontribusi: {(0.2 * (presentationScore || 0)).toFixed(1)} poin
                  </span>
                </div>

                {/* 2. Penguasaan Materi */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="font-bold text-xs text-slate-800">
                      2. Penguasaan Materi
                    </label>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5110f4]/10 text-[#5110f4]">
                      Bobot 30%
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={masteryScore}
                    onChange={(e) => setMasteryScore(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-bold rounded-lg border border-slate-300 bg-white text-slate-800 focus:ring-2 focus:ring-[#5110f4]"
                  />
                  <span className="text-[10px] text-slate-500 block">
                    Kontribusi: {(0.3 * (masteryScore || 0)).toFixed(1)} poin
                  </span>
                </div>

                {/* 3. Metodologi & Hasil */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="font-bold text-xs text-slate-800">
                      3. Metodologi & Hasil
                    </label>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5110f4]/10 text-[#5110f4]">
                      Bobot 30%
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={methodologyScore}
                    onChange={(e) => setMethodologyScore(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-bold rounded-lg border border-slate-300 bg-white text-slate-800 focus:ring-2 focus:ring-[#5110f4]"
                  />
                  <span className="text-[10px] text-slate-500 block">
                    Kontribusi: {(0.3 * (methodologyScore || 0)).toFixed(1)} poin
                  </span>
                </div>

                {/* 4. Standar Penulisan */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="font-bold text-xs text-slate-800">
                      4. Standar Penulisan
                    </label>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5110f4]/10 text-[#5110f4]">
                      Bobot 20%
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={writingScore}
                    onChange={(e) => setWritingScore(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-bold rounded-lg border border-slate-300 bg-white text-slate-800 focus:ring-2 focus:ring-[#5110f4]"
                  />
                  <span className="text-[10px] text-slate-500 block">
                    Kontribusi: {(0.2 * (writingScore || 0)).toFixed(1)} poin
                  </span>
                </div>
              </div>

              {/* Total Summary */}
              <div className="p-4 rounded-xl bg-blue-900 text-white flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-blue-200 uppercase font-semibold block">
                    Total Nilai Akhir Individu Anda:
                  </span>
                  <span className="text-2xl font-extrabold text-cyan-300">
                    {individualWeighted}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-blue-200 block">Formula UTM:</span>
                  <span className="text-xs font-semibold text-white">
                    20% Pres + 30% Peng + 30% Met + 20% Tulis
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl font-bold text-xs bg-[#5110f4] hover:bg-[#4209cf] text-white shadow-blue-500/20 hover:shadow-md flex items-center justify-center gap-2 transition-all"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Simpan & Sinkronisasi Nilai Sidang
              </button>
            </form>
          </div>
        </div>

        {/* Kolom Kanan: Rangkuman Skor Seluruh Evaluator & Hasil SIAKAD */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Rekapitulasi Nilai Sidang</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Kalkulasi otomatis Service Task P8 & SIAKAD
                </p>
              </div>
              <button
                type="button"
                onClick={() => fetchEventScores(selectedEventId)}
                className="p-1.5 text-slate-400 hover:text-[#5110f4] rounded-lg hover:bg-slate-100 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {/* Big Grade Badge */}
            <div className="p-5 rounded-2xl bg-[#fde4d9] text-[#0a0118] text-center space-y-2">
              <span className="text-[11px] font-bold text-[#52456b] uppercase tracking-wider block">
                {eventDetails?.all_examiners_scored
                  ? "Nilai Akhir Ditetapkan (Siap Disahkan Kajur)"
                  : "Rata-rata Sementara (Menunggu Semua Penguji)"}
              </span>
              <div className="text-5xl font-black text-[#5110f4]">
                {eventDetails?.final_letter_grade || "-"}
              </div>
              <div className="text-xs text-[#0a0118]">
                Skor Numerik:{" "}
                <span className="font-bold text-sm">
                  {eventDetails?.final_numeric_score ?? "-"}
                </span>{" "}
                / 100
              </div>

              <div className="pt-2 border-t border-[#f9a380]/50 text-[11px] font-bold">
                Progres Dewan Penguji: {eventDetails?.scored_examiners_count || 0} dari{" "}
                {eventDetails?.required_examiners_count || 2} Penguji Sudah Menilai
              </div>
            </div>

            {/* Progres Masing-Masing Penguji */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-[#0a0118] uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#5110f4]" />
                Status Penilaian Dewan Penguji
              </span>

              {(eventDetails?.examiners_progress || []).length > 0 ? (
                <div className="space-y-2">
                  {eventDetails.examiners_progress.map((ex: any) => (
                    <div
                      key={ex.lecturer_id}
                      className="p-3 rounded-xl border border-[#e4dcf5] bg-[#f8f5ff] text-xs flex items-center justify-between"
                    >
                      <div>
                        <span className="font-bold text-[#0a0118] block">{ex.full_name}</span>
                        <span className="text-[10px] text-[#52456b] font-medium">
                          {ex.examiner_role?.replace(/_/g, " ")}
                        </span>
                      </div>
                      {ex.has_scored ? (
                        <div className="text-right">
                          <span className="font-extrabold text-emerald-700 text-sm block">
                            {ex.weighted_score}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-700">✓ Sudah Menilai</span>
                        </div>
                      ) : (
                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#f7de50] text-[#0a0118]">
                          Belum Menilai
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#52456b] p-3 bg-[#f8f5ff] rounded-xl text-center">
                  Belum ada data penguji untuk sidang ini.
                </p>
              )}
            </div>

            {/* Note K9 */}
            <div className="p-3 rounded-xl bg-[#f1ecf9] border border-[#e4dcf5] text-[#0a0118] text-xs flex items-start gap-2">
              <Award className="w-4 h-4 shrink-0 text-[#5110f4] mt-0.5" />
              <span>
                Nilai akhir baru dikunci dan dikirim ke antrean pengesahan Ketua Jurusan setelah <strong>kedua dosen penguji</strong> menyelesaikan penilaian.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

