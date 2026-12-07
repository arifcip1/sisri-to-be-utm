"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Calendar,
  Clock,
  Play,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Plus,
  Bell,
  ChevronLeft,
  ChevronRight,
  Users,
  Save,
  Minus,
} from "lucide-react";

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const DAY_HEADERS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export default function MasterKalenderTimerPage() {
  const [mounted, setMounted] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [simulationResult, setSimulationResult] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [holidays, setHolidays] = useState<any[]>([]);
  const [loadingCalendar, setLoadingCalendar] = useState(true);

  // Navigasi Kalender Bulanan (default bulan saat ini di tahun 2026)
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth());
  const selectedYear = 2026;

  // Form input libur baru
  const [newDate, setNewDate] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [addingHoliday, setAddingHoliday] = useState(false);

  // Master Kuota Dosen (UC-P6)
  const [lecturers, setLecturers] = useState<any[]>([]);
  const [researchFields, setResearchFields] = useState<any[]>([]);
  const [loadingLecturers, setLoadingLecturers] = useState(true);
  const [filterFieldCode, setFilterFieldCode] = useState<string>("ALL");
  const [quotaDrafts, setQuotaDrafts] = useState<Record<string, number>>({});
  const [savingLecturerId, setSavingLecturerId] = useState<string | null>(null);
  const [quotaFeedback, setQuotaFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const fetchLecturers = async () => {
    setLoadingLecturers(true);
    try {
      const token = localStorage.getItem("sisri_token");
      const res = await fetch("/api/v1/master/lecturers", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (data.success) {
        const list = data.data?.lecturers || [];
        setLecturers(list);
        setResearchFields(data.data?.research_fields || []);
        const drafts: Record<string, number> = {};
        for (const lec of list) {
          drafts[lec.id] = lec.supervision_quota;
        }
        setQuotaDrafts(drafts);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingLecturers(false);
    }
  };

  const handleSaveQuota = async (lecturerId: string) => {
    const newQuota = quotaDrafts[lecturerId];
    if (newQuota === undefined || newQuota < 0 || !Number.isInteger(newQuota)) {
      setQuotaFeedback({ type: "error", message: "Nilai kuota harus berupa bilangan bulat minimal 0." });
      return;
    }

    setSavingLecturerId(lecturerId);
    setQuotaFeedback(null);
    try {
      const token = localStorage.getItem("sisri_token");
      const res = await fetch(`/api/v1/lecturers/${lecturerId}/quota`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ supervision_quota: newQuota }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setQuotaFeedback({ type: "error", message: data.message || "Gagal memperbarui kuota dosen." });
      } else {
        setQuotaFeedback({ type: "success", message: data.message || "Kuota dosen berhasil diperbarui." });
        setLecturers((prev) =>
          prev.map((lec) =>
            lec.id === lecturerId
              ? { ...lec, supervision_quota: newQuota, is_quota_full: newQuota <= 0 }
              : lec
          )
        );
      }
    } catch {
      setQuotaFeedback({ type: "error", message: "Terjadi kesalahan jaringan saat menyimpan kuota." });
    } finally {
      setSavingLecturerId(null);
    }
  };

  const fetchCalendar = async () => {
    setLoadingCalendar(true);
    try {
      const token = localStorage.getItem("sisri_token");
      const res = await fetch(`/api/v1/master/working-calendar?year=${selectedYear}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      setHolidays(data.data?.holidays || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingCalendar(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    fetchCalendar();
    fetchLecturers();
  }, []);

  const handleTriggerTimerSimulation = async () => {
    setTriggering(true);
    setErrorMsg("");

    try {
      const token = localStorage.getItem("sisri_token");
      const res = await fetch("/api/v1/system/timers/trigger-check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Gagal menjalankan simulasi timer.");
      }

      setSimulationResult(data.data);
    } catch (err: any) {
      setErrorMsg(err.message || "Terjadi kesalahan saat mengeksekusi simulasi timer.");
    } finally {
      setTriggering(false);
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDate || !newDesc) return;

    setAddingHoliday(true);
    try {
      const token = localStorage.getItem("sisri_token");
      const res = await fetch("/api/v1/master/working-calendar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          date: newDate,
          is_working_day: false,
          holiday_description: newDesc,
        }),
      });

      if (res.ok) {
        const addedMonth = new Date(newDate).getMonth();
        if (!isNaN(addedMonth)) {
          setSelectedMonth(addedMonth);
        }
        setNewDate("");
        setNewDesc("");
        fetchCalendar();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAddingHoliday(false);
    }
  };

  // Pemetaan tanggal libur: "YYYY-MM-DD" -> description
  const holidayMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of holidays) {
      const key = typeof h.date === "string" ? h.date.slice(0, 10) : "";
      if (key) map.set(key, h.description || "Hari Libur");
    }
    return map;
  }, [holidays]);

  // Bangun grid kalender untuk bulan terpilih
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(selectedYear, selectedMonth, 1).getDay(); // 0=Min .. 6=Sab
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();

    const cells: Array<{
      day: number | null;
      dateKey?: string;
      isWeekend?: boolean;
      holidayDesc?: string | null;
    }> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(selectedMonth + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      const dateKey = `${selectedYear}-${mm}-${dd}`;
      const dow = new Date(selectedYear, selectedMonth, d).getDay();
      const isWeekend = dow === 0 || dow === 6;
      const holidayDesc = holidayMap.get(dateKey) || null;
      cells.push({ day: d, dateKey, isWeekend, holidayDesc });
    }

    return cells;
  }, [selectedMonth, selectedYear, holidayMap]);

  // Daftar hari libur khusus bulan yang sedang dilihat
  const monthHolidays = useMemo(() => {
    const prefix = `${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}-`;
    return holidays
      .filter((h) => typeof h.date === "string" && h.date.startsWith(prefix))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [holidays, selectedMonth, selectedYear]);

  const filteredLecturers = useMemo(() => {
    if (filterFieldCode === "ALL") return lecturers;
    return lecturers.filter((l) => l.research_field?.code === filterFieldCode);
  }, [lecturers, filterFieldCode]);

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      {/* Header Bersih */}
      <div className="border-b border-[#e4dcf5] pb-4">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
          Master Data Kuota Dosen, Kalender Kerja &amp; SLA
        </h1>
        <p className="text-xs text-[#52456b] mt-1">
          Kelola kuota bimbingan dosen per bidang minat (UC-P6), daftar hari libur resmi akademik per bulan, dan jalankan pengecekan batas waktu SLA.
        </p>
      </div>

      {/* Section 0: Master Kuota Bimbingan Dosen (UC-P6) */}
      <div className="bg-white rounded-2xl border border-[#e4dcf5] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e4dcf5] pb-4">
          <div>
            <h2 className="text-base font-bold text-[#0a0118] flex items-center gap-2">
              <Users className="w-4.5 h-4.5 text-[#5110f4]" />
              Master Kuota Bimbingan Dosen (UC-P6)
            </h2>
            <p className="text-xs text-[#52456b] mt-0.5">
              Atur sisa kuota bimbingan aktif per dosen. Kuota juga otomatis berkurang 1 saat pengajuan topik disetujui oleh Dospem 1 &amp; 2.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterFieldCode}
              onChange={(e) => setFilterFieldCode(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#e4dcf5] bg-[#f8f5ff] text-xs font-bold text-[#0a0118] focus:outline-none focus:ring-2 focus:ring-[#5110f4]/30"
            >
              <option value="ALL">Semua Bidang ({lecturers.length} Dosen)</option>
              {researchFields.map((f) => (
                <option key={f.id} value={f.code}>
                  {f.code} — {f.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={fetchLecturers}
              className="p-2 rounded-xl border border-[#e4dcf5] hover:bg-[#f1ecf9] text-[#5110f4]"
              title="Muat Ulang Master Dosen"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {quotaFeedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 font-medium ${
              quotaFeedback.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {quotaFeedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{quotaFeedback.message}</span>
          </div>
        )}

        {loadingLecturers ? (
          <div className="py-10 text-center text-xs text-[#52456b] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#5110f4]" />
            Memuat daftar master dosen...
          </div>
        ) : filteredLecturers.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#52456b]">
            Tidak ada dosen pada bidang keahlian yang dipilih.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#e4dcf5] rounded-2xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f8f5ff] border-b border-[#e4dcf5] text-[11px] font-extrabold text-[#52456b] uppercase">
                  <th className="py-3 px-4">Dosen &amp; NIP</th>
                  <th className="py-3 px-4">Bidang Minat</th>
                  <th className="py-3 px-4 text-center">Bimbingan Aktif</th>
                  <th className="py-3 px-4 text-center">Status Kuota</th>
                  <th className="py-3 px-4 text-right">Kelola Sisa Kuota</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e4dcf5]">
                {filteredLecturers.map((lec) => {
                  const draftVal = quotaDrafts[lec.id] ?? lec.supervision_quota;
                  const isDirty = draftVal !== lec.supervision_quota;
                  const isSaving = savingLecturerId === lec.id;

                  return (
                    <tr key={lec.id} className="hover:bg-[#f8f5ff]/50 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#0a0118]">{lec.full_name}</div>
                        <div className="text-[11px] font-mono text-[#52456b]">{lec.identity_number}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-lg bg-[#f1ecf9] text-[#5110f4] font-bold text-[11px]">
                          {lec.research_field?.code || "-"}
                        </span>
                        <span className="text-[11px] text-[#52456b] ml-2 hidden md:inline">
                          {lec.research_field?.name || "Umum"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-[#0a0118]">
                        {lec.active_supervisions_count} Mhs
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            lec.supervision_quota > 0
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-red-50 text-red-700 border-red-200"
                          }`}
                        >
                          {lec.supervision_quota > 0
                            ? `Tersedia (${lec.supervision_quota})`
                            : "KUOTA PENUH (0)"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setQuotaDrafts((prev) => ({
                                ...prev,
                                [lec.id]: Math.max(0, (prev[lec.id] ?? lec.supervision_quota) - 1),
                              }))
                            }
                            className="p-1.5 rounded-lg border border-[#e4dcf5] bg-white hover:bg-[#f1ecf9] text-[#0a0118]"
                            title="Kurangi 1"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            aria-label={`Kuota ${lec.full_name}`}
                            value={draftVal}
                            onChange={(e) => {
                              const parsed = parseInt(e.target.value, 10);
                              setQuotaDrafts((prev) => ({
                                ...prev,
                                [lec.id]: Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(100, parsed)),
                              }));
                            }}
                            className="w-16 text-center py-1.5 px-2 rounded-lg border border-[#e4dcf5] bg-white font-bold text-[#0a0118] focus:outline-none focus:ring-2 focus:ring-[#5110f4]/30"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setQuotaDrafts((prev) => ({
                                ...prev,
                                [lec.id]: Math.min(100, (prev[lec.id] ?? lec.supervision_quota) + 1),
                              }))
                            }
                            className="p-1.5 rounded-lg border border-[#e4dcf5] bg-white hover:bg-[#f1ecf9] text-[#0a0118]"
                            title="Tambah 1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveQuota(lec.id)}
                            disabled={isSaving || !isDirty}
                            className="ml-1 px-3 py-1.5 rounded-lg bg-[#5110f4] hover:bg-[#4209cf] text-white font-bold text-[11px] flex items-center gap-1 transition disabled:opacity-40"
                          >
                            {isSaving ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                            Simpan
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section 1: Pemicu Pengecekan SLA */}
      <div className="bg-white rounded-2xl border border-[#e4dcf5] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e4dcf5] pb-4">
          <div>
            <h2 className="text-base font-bold text-[#0a0118] flex items-center gap-2">
              <Clock className="w-4.5 h-4.5 text-[#5110f4]" />
              Pengecekan Batas Waktu SLA (Background Worker)
            </h2>
            <p className="text-xs text-[#52456b] mt-0.5">
              Memeriksa antrean topik, bimbingan, revisi, dan proyek penelitian yang melampaui batas 2 semester secara sinkron dengan database.
            </p>
          </div>

          <button
            type="button"
            onClick={handleTriggerTimerSimulation}
            disabled={triggering}
            className="px-5 py-2.5 rounded-xl bg-[#5110f4] hover:bg-[#4209cf] text-white text-xs font-bold transition flex items-center gap-2 shrink-0 disabled:opacity-60"
          >
            {triggering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
            {triggering ? "Memeriksa Database..." : "Jalankan Pengecekan SLA"}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2 text-xs font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {simulationResult && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" />
                <span className="font-bold">
                  Pengecekan selesai pada {new Date(simulationResult.triggered_at).toLocaleString("id-ID")}
                </span>
              </div>
              <span className="font-bold text-emerald-800 bg-white px-2.5 py-1 rounded-lg border border-emerald-200">
                {simulationResult.reminders_created_count} Pengingat Baru • {simulationResult.status_transitions_count} Transisi Baru
              </span>
            </div>

            {/* 4 Kartu Ringkasan (Sinkron Penuh) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-[#fde4d9] text-xs">
                <span className="text-[#52456b] font-semibold block">Topik Lewat SLA</span>
                <span className="text-2xl font-black text-[#0a0118] mt-1 block">
                  {simulationResult.summary?.overdue_topics ?? 0}
                </span>
                <span className="text-[10px] text-[#52456b]">Batas 3 Hari Kerja</span>
              </div>

              <div className="p-4 rounded-xl bg-[#fde4d9] text-xs">
                <span className="text-[#52456b] font-semibold block">Bimbingan Lewat SLA</span>
                <span className="text-2xl font-black text-[#0a0118] mt-1 block">
                  {simulationResult.summary?.overdue_guidance ?? 0}
                </span>
                <span className="text-[10px] text-[#52456b]">Batas 2 Hari Kerja</span>
              </div>

              <div className="p-4 rounded-xl bg-[#fde4d9] text-xs">
                <span className="text-[#52456b] font-semibold block">Revisi Lewat SLA</span>
                <span className="text-2xl font-black text-[#0a0118] mt-1 block">
                  {(simulationResult.summary?.overdue_sempro_revisions ?? 0) +
                    (simulationResult.summary?.overdue_defense_revisions ?? 0)}
                </span>
                <span className="text-[10px] text-[#52456b]">Batas 3 Hari Kerja</span>
              </div>

              <div className="p-4 rounded-xl bg-[#fde4d9] text-xs">
                <span className="text-[#52456b] font-semibold block">Kedaluwarsa (&gt; 2 Sem)</span>
                <span className="text-2xl font-black text-red-700 mt-1 block">
                  {simulationResult.total_expired_count ?? simulationResult.status_transitions_count ?? 0}
                </span>
                <span className="text-[10px] text-[#52456b]">
                  {simulationResult.status_transitions_count > 0
                    ? `${simulationResult.status_transitions_count} baru dialihkan hari ini`
                    : "Total proyek kedaluwarsa"}
                </span>
              </div>
            </div>

            {/* Daftar Proyek Kedaluwarsa (Sinkron dengan DB) */}
            {simulationResult.expired_projects?.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#0a0118] uppercase tracking-wider block">
                  Mahasiswa Melewati Batas Penelitian 2 Semester:
                </span>
                <div className="space-y-1.5">
                  {simulationResult.expired_projects.map((ep: any) => (
                    <div
                      key={ep.projectId}
                      className="p-3 rounded-xl border border-red-200 bg-red-50 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-bold text-red-900">
                          {ep.studentName} ({ep.studentNim})
                        </span>
                        <p className="text-[11px] text-red-800 mt-0.5">{ep.currentTitle}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-red-600 text-white text-[10px] font-bold shrink-0 self-start sm:self-center">
                        Kedaluwarsa (Wajib Ganti Topik)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Daftar Reminder Baru */}
            {simulationResult.reminders_created?.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#0a0118] uppercase tracking-wider flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-[#5110f4]" />
                  Log Pengingat Baru Terkirim ({simulationResult.reminders_created.length})
                </span>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {simulationResult.reminders_created.map((rem: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl border border-[#e4dcf5] bg-[#f8f5ff] text-xs flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#f7de50] text-[#0a0118]">
                          {rem.timer}
                        </span>
                        <span className="font-semibold text-[#0a0118]">{rem.sourceType}</span>
                      </div>
                      <span className="text-[11px] text-[#52456b] truncate max-w-xs">
                        {rem.title || `ID: ${rem.id?.slice(0, 8)}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Section 2: Kalender Kerja Bulanan Interaktif (Poin 15) */}
      <div className="bg-white rounded-2xl border border-[#e4dcf5] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e4dcf5] pb-4">
          <div>
            <h2 className="text-base font-bold text-[#0a0118] flex items-center gap-2">
              <Calendar className="w-4.5 h-4.5 text-[#5110f4]" />
              Kalender Kerja Akademik {selectedYear}
            </h2>
            <p className="text-xs text-[#52456b] mt-0.5">
              Hari Sabtu, Minggu, dan tanggal libur merah otomatis dikecualikan dari perhitungan SLA hari kerja.
            </p>
          </div>

          {/* Kontrol Navigasi Bulan */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => (m === 0 ? 11 : m - 1))}
              className="p-2 rounded-xl border border-[#e4dcf5] hover:bg-[#f1ecf9] text-[#0a0118]"
              title="Bulan Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="px-3.5 py-2 rounded-xl border border-[#e4dcf5] bg-[#f8f5ff] text-xs font-bold text-[#0a0118] focus:outline-none focus:ring-2 focus:ring-[#5110f4]/30"
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx}>
                  {name} {selectedYear}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => (m === 11 ? 0 : m + 1))}
              className="p-2 rounded-xl border border-[#e4dcf5] hover:bg-[#f1ecf9] text-[#0a0118]"
              title="Bulan Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={fetchCalendar}
              className="p-2 rounded-xl border border-[#e4dcf5] hover:bg-[#f1ecf9] text-[#5110f4]"
              title="Muat Ulang"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Grid Kalender + Panel Keterangan Bulan Ini */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Kalender Grid 7 Kolom */}
          <div className="lg:col-span-8 space-y-3">
            {/* Legenda */}
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-[#52456b]">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-white border border-[#e4dcf5]"></span>
                Hari Kerja
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#f1ecf9] border border-[#d6cbe9]"></span>
                Akhir Pekan (Sab–Min)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#fde4d9] border border-[#f9a380]"></span>
                Libur Nasional / Kampus
              </span>
            </div>

            {loadingCalendar ? (
              <div className="py-12 text-center text-xs text-[#52456b]">Memuat kalender...</div>
            ) : (
              <div className="border border-[#e4dcf5] rounded-2xl overflow-hidden">
                {/* Header Hari */}
                <div className="grid grid-cols-7 bg-[#f1ecf9] border-b border-[#e4dcf5]">
                  {DAY_HEADERS.map((h, i) => (
                    <div
                      key={h}
                      className={`py-2.5 text-center text-[11px] font-extrabold uppercase ${
                        i === 0 || i === 6 ? "text-[#5110f4]" : "text-[#0a0118]"
                      }`}
                    >
                      {h}
                    </div>
                  ))}
                </div>

                {/* Sel Tanggal */}
                <div className="grid grid-cols-7 divide-x divide-y divide-[#e4dcf5]">
                  {calendarCells.map((cell, idx) => {
                    if (cell.day === null) {
                      return <div key={`empty-${idx}`} className="h-20 bg-[#f8f5ff]/60" />;
                    }

                    const isHoliday = !!cell.holidayDesc;
                    const bgClass = isHoliday
                      ? "bg-[#fde4d9]"
                      : cell.isWeekend
                      ? "bg-[#f1ecf9]/70"
                      : "bg-white";

                    return (
                      <div
                        key={cell.dateKey}
                        title={cell.holidayDesc || (cell.isWeekend ? "Akhir Pekan" : "Hari Kerja")}
                        className={`h-20 p-2 flex flex-col justify-between ${bgClass}`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-xs font-extrabold ${
                              isHoliday
                                ? "text-[#0a0118]"
                                : cell.isWeekend
                                ? "text-[#5110f4]"
                                : "text-[#0a0118]"
                            }`}
                          >
                            {cell.day}
                          </span>
                          {isHoliday && (
                            <span className="w-2 h-2 rounded-full bg-[#5110f4]" />
                          )}
                        </div>

                        {isHoliday ? (
                          <span className="text-[10px] leading-tight font-semibold text-[#0a0118] line-clamp-2">
                            {cell.holidayDesc}
                          </span>
                        ) : cell.isWeekend ? (
                          <span className="text-[10px] text-[#52456b]">Libur</span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Panel Kanan: Daftar Libur Bulan Ini + Tambah Libur */}
          <div className="lg:col-span-4 space-y-4">
            <div className="p-4 rounded-2xl bg-[#f8f5ff] border border-[#e4dcf5] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#0a0118] uppercase">
                  Hari Libur — {MONTH_NAMES[selectedMonth]}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#f7de50] text-[#0a0118]">
                  {monthHolidays.length} Hari
                </span>
              </div>

              {monthHolidays.length === 0 ? (
                <p className="text-xs text-[#52456b] py-3 text-center">
                  Tidak ada hari libur nasional/khusus selain akhir pekan pada bulan {MONTH_NAMES[selectedMonth]}.
                </p>
              ) : (
                <div className="space-y-2">
                  {monthHolidays.map((h, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-white border border-[#e4dcf5] text-xs"
                    >
                      <span className="font-bold text-[#0a0118] block">{h.description}</span>
                      <span className="text-[11px] font-mono text-[#5110f4] mt-0.5 block">
                        {new Date(h.date).toLocaleDateString("id-ID", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Form Tambah Hari Libur */}
            <form
              onSubmit={handleAddHoliday}
              className="p-4 bg-white border border-[#e4dcf5] rounded-2xl space-y-3"
            >
              <span className="text-xs font-extrabold text-[#0a0118] uppercase block">
                Tambah Hari Libur Baru
              </span>
              <div>
                <label className="block text-[11px] font-semibold text-[#52456b] mb-1">Tanggal</label>
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#e4dcf5] bg-white text-[#0a0118] focus:outline-none focus:ring-2 focus:ring-[#5110f4]/30"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#52456b] mb-1">Keterangan</label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Dies Natalis UTM"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#e4dcf5] bg-white text-[#0a0118] focus:outline-none focus:ring-2 focus:ring-[#5110f4]/30"
                />
              </div>
              <button
                type="submit"
                disabled={addingHoliday}
                className="w-full py-2.5 px-3 rounded-xl bg-[#5110f4] hover:bg-[#4209cf] text-white text-xs font-bold transition flex items-center justify-center gap-1.5"
              >
                {addingHoliday ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                Simpan ke Kalender
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
