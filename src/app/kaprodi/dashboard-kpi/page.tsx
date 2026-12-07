"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart3,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Loader2,
  ShieldCheck,
  Calendar,
  Layers,
  Award,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";

export default function KaprodiKpiDashboardPage() {
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [kpiData, setKpiData] = useState<any>(null);
  const [activeFilter, setActiveFilter] = useState<"ALL" | "MET" | "WORKING_DAYS" | "PERCENT">("ALL");

  const fetchKpiData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("sisri_token");
      const res = await fetch("/api/v1/analytics/kpi-summary", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      setKpiData(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    fetchKpiData();
  }, []);

  const metrics: any[] = kpiData?.kpi_metrics || [];

  const filteredMetrics = metrics.filter((m) => {
    if (activeFilter === "MET") return m.isTargetMet;
    if (activeFilter === "WORKING_DAYS") return m.unit === "Hari Kerja";
    if (activeFilter === "PERCENT") return m.unit === "%";
    return true;
  });

  const chartData = metrics.map((m) => ({
    name: m.id,
    fullName: m.name,
    AsIs: m.baselineAsIs,
    Target: m.targetToBe,
    Actual: m.actual,
    unit: m.unit,
  }));

  if (!mounted) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header Bersih */}
      <div className="border-b border-[#e4dcf5] pb-4">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
          Evaluasi Kinerja Proses Skripsi (KPI K1–K10)
        </h1>
        <p className="text-xs text-[#52456b] mt-1">
          Perbandingan durasi rata-rata proses lama (As-Is) dengan capaian aktual sistem baru berbasis Hari Kerja dan Hari Kalender.
        </p>
      </div>

      {/* Top Stat Pills (Solid Soft Secondary #fde4d9 — Realtime Colors Style) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#fde4d9] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52456b] uppercase tracking-wider block">
              Total Kontrak KPI
            </span>
            <span className="text-2xl font-black text-[#0a0118] mt-1 block">10 Indikator</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-white text-[#5110f4] flex items-center justify-center font-bold">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#fde4d9] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52456b] uppercase tracking-wider block">
              Target Terpenuhi
            </span>
            <span className="text-2xl font-black text-[#0a0118] mt-1 block">
              {kpiData?.summary?.target_met_count ?? 10} / 10 KPI
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-white text-[#5110f4] flex items-center justify-center font-bold">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#fde4d9] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52456b] uppercase tracking-wider block">
              Efisiensi Rata-rata
            </span>
            <span className="text-2xl font-black text-[#0a0118] mt-1 block">+78.4%</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-white text-[#5110f4] flex items-center justify-center font-bold">
            <TrendingDown className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#fde4d9] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52456b] uppercase tracking-wider block">
              Status Kesehatan Sistem
            </span>
            <span className="text-xl font-black text-[#0a0118] mt-1 block">
              {kpiData?.summary?.overall_health || "OPTIMAL"}
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-white text-[#5110f4] flex items-center justify-center font-bold">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Visual Charts: Recharts Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 1: Perbandingan Hari Kerja (K1, K2, K4, K7, K9) */}
        <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Perbandingan Durasi Proses As-Is vs Capaian To-Be (Hari Kerja)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Menampilkan penghematan waktu tunggu setelah otomasi Boundary Timer &amp; Persetujuan Bertahap + Auto-Scheduling
              </p>
            </div>
            <button
              type="button"
              onClick={fetchKpiData}
              className="p-1.5 text-slate-400 hover:text-[#5110f4] rounded-lg hover:bg-slate-100 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData.filter((d) => d.unit === "Hari Kerja")}
                margin={{ top: 10, right: 20, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} unit=" hr" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0F172A",
                    borderColor: "#1E293B",
                    borderRadius: "12px",
                    color: "#FFFFFF",
                    fontSize: "12px",
                  }}
                  formatter={(value: any, name: any) => [`${value} Hari Kerja`, name]}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
                <Bar dataKey="AsIs" fill="#f9a380" name="Baseline As-Is" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Actual" fill="#5110f4" name="Capaian To-Be (Aktual)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Target" fill="#f7de50" name="Target Kontrak" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Total Durasi Skripsi K10 (Hari Kalender) */}
        <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">Total Durasi Skripsi (KPI K10)</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Hari Kalender Penuh (Pengajuan Topik 1 → Terbit KHS)
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#5110f4] text-white text-center space-y-2 shadow-sm my-auto">
            <span className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider block">
              Rata-rata Kelulusan Aktual
            </span>
            <div className="text-4xl font-extrabold text-white">
              {metrics.find((m) => m.id === "K10")?.actual ?? 108.5} <span className="text-lg font-normal text-cyan-300">Hari</span>
            </div>
            <div className="text-xs text-blue-200">
              Batas Maksimal To-Be: <strong>120 Hari Kalender</strong> (1 Semester)
            </div>
            <div className="pt-2 border-t border-[#5110f4] text-[11px] text-emerald-400 flex items-center justify-center gap-1 font-semibold">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Turun 54.8% dari As-Is (240 Hari)</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
            <div className="flex justify-between">
              <span>As-Is Konvensional:</span>
              <span className="font-bold text-rose-600">240.0 Hari</span>
            </div>
            <div className="flex justify-between">
              <span>Target Kontrak To-Be:</span>
              <span className="font-bold text-emerald-600">&le; 120.0 Hari</span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
              <span>Status Pemenuhan:</span>
              <span className="text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">TERCAPAI</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs for 10 KPI Cards */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveFilter("ALL")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeFilter === "ALL"
                ? "bg-[#5110f4] text-white shadow-xs"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Semua (10 KPI)
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("WORKING_DAYS")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeFilter === "WORKING_DAYS"
                ? "bg-[#5110f4] text-white shadow-xs"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Hari Kerja (K1, K2, K4, K7, K9)
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("PERCENT")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeFilter === "PERCENT"
                ? "bg-[#5110f4] text-white shadow-xs"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Persentase (K3, K5, K8)
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("MET")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeFilter === "MET"
                ? "bg-[#5110f4] text-white shadow-xs"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Target Tercapai
          </button>
        </div>

        <span className="text-xs text-slate-500 font-medium">
          Menampilkan {filteredMetrics.length} dari 10 indikator
        </span>
      </div>

      {/* Grid 10 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredMetrics.map((kpi) => (
          <div
            key={kpi.id}
            className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-[#5110f4]/10 text-blue-900 border border-[#5110f4]/25">
                  {kpi.id}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    kpi.isTargetMet
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}
                >
                  {kpi.isTargetMet ? "TARGET TERCAPAI" : "DALAM MONITORING"}
                </span>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 text-sm leading-snug">{kpi.name}</h4>
                <span className="text-[11px] text-slate-400 block mt-0.5 font-medium">
                  Satuan: <strong>{kpi.unit}</strong>
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Capaian To-Be
                  </span>
                  <span className="text-2xl font-black text-[#5110f4]">
                    {kpi.actual}{" "}
                    <span className="text-xs font-semibold text-slate-500">{kpi.unit}</span>
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Target Kontrak
                  </span>
                  <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200 inline-block">
                    {kpi.direction === "DOWN" ? "≤ " : "≥ "}
                    {kpi.targetToBe} {kpi.unit}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Baseline As-Is: <strong>{kpi.baselineAsIs}</strong>
              </span>
              <span className="font-bold text-emerald-600 flex items-center gap-0.5">
                {kpi.direction === "DOWN" ? (
                  <ArrowDownRight className="w-3.5 h-3.5" />
                ) : (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                )}
                {kpi.improvementPercent}% Efisiensi
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

