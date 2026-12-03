"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Clock,
  Sparkles,
  ShieldCheck,
  FileText,
  Printer,
  Calendar,
  GraduationCap,
  Loader2,
  ExternalLink,
  ChevronRight,
  QrCode,
} from "lucide-react";

export default function KhsNilaiPage() {
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<any>(null);
  const [khsData, setKhsData] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("sisri_token");
        const userStr = localStorage.getItem("sisri_user");
        if (!userStr) return;
        const user = JSON.parse(userStr);

        const projRes = await fetch(`/api/v1/topics/submissions`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const projData = await projRes.json();
        const currentProj = projData.data?.projects?.find(
          (p: any) => p.studentId === user.id
        );

        if (currentProj) {
          setProject(currentProj);

          const res = await fetch(`/api/v1/siakad/khs/${currentProj.id}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          const data = await res.json();
          setKhsData(data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#5110f4]" />
        <p className="text-sm text-slate-500 font-medium">Memuat data KHS & Sertifikat Kelulusan...</p>
      </div>
    );
  }

  const siakad = khsData?.siakad;
  const kpi = khsData?.kpi;
  const isPublished = !!siakad?.khs_published_at;

  return (
    <div className="space-y-6">
      {/* Header Bersih */}
      <div className="border-b border-[#e4dcf5] pb-4 print:hidden">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
          Kartu Hasil Studi (KHS) Skripsi
        </h1>
        <p className="text-xs text-[#52456b] mt-1">
          Transkrip nilai akhir skripsi yang disahkan secara digital oleh Ketua Jurusan dan terintegrasi ke SIAKAD.
        </p>
      </div>

      {/* Main KHS Certificate / Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden p-8 sm:p-12 relative max-w-4xl mx-auto space-y-8">
        {/* Certificate Header UTM */}
        <div className="text-center border-b-2 border-slate-900 pb-6 space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#5110f4] flex items-center justify-center text-white shadow-md mb-2">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-wider uppercase">
            KEMENTERIAN PENDIDIKAN, KEBUDAYAAN, RISET, DAN TEKNOLOGI
          </h2>
          <h3 className="text-base sm:text-lg font-extrabold text-blue-900">
            UNIVERSITAS TRUNOJOYO MADURA • FAKULTAS TEKNIK
          </h3>
          <p className="text-xs text-slate-600 font-medium">
            Program Studi S1 Teknik Informatika • Sistem Informasi Skripsi Terintegrasi (SISRI To-Be)
          </p>
        </div>

        {/* Status Alert if not published yet */}
        {!isPublished && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-3 text-xs">
            <Clock className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold block">Status: Menunggu Pengesahan Digital Kajur</span>
              <span>
                Nilai sidang telah dikalkulasi (Predikat: <strong>{siakad?.final_letter_grade || "-"}</strong>).
                KHS resmi akan tampil segera setelah Ketua Jurusan membubuhkan tanda tangan digital.
              </span>
            </div>
          </div>
        )}

        {/* Student Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-medium shrink-0">Nama Mahasiswa:</span>
              <span className="font-bold text-[#0a0118] text-right">{khsData?.student?.fullName || "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Nomor Induk Mahasiswa (NIM):</span>
              <span className="font-mono font-bold text-slate-900">{khsData?.student?.identityNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Bidang Penelitian:</span>
              <span className="font-semibold text-slate-900">{khsData?.research_field}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Jalur Kelulusan:</span>
              <span className="font-semibold text-slate-900">{khsData?.entry_path}</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-medium shrink-0">Dosen Pembimbing 1:</span>
              <span className="font-semibold text-[#0a0118] text-right">{khsData?.supervisor1?.fullName || "-"}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-medium shrink-0">Dosen Pembimbing 2:</span>
              <span className="font-semibold text-[#0a0118] text-right">{khsData?.supervisor2?.fullName || "-"}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-medium shrink-0">Dosen Wali SIAKAD:</span>
              <span className="font-semibold text-[#0a0118] text-right">{siakad?.academic_advisor?.fullName || "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Status KRS Skripsi:</span>
              <span className="font-bold text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded-md">
                TERVERIFIKASI AKTIF
              </span>
            </div>
          </div>
        </div>

        {/* Thesis Title Box */}
        <div className="p-5 rounded-2xl bg-[#f8f5ff]/60 border border-[#5110f4]/25 text-center space-y-1">
          <span className="text-[11px] font-bold text-[#5110f4] uppercase tracking-wider block">
            Judul Tugas Akhir / Skripsi yang Telah Dipertahankan
          </span>
          <p className="text-sm sm:text-base font-extrabold text-slate-900 italic">
            "{khsData?.current_title}"
          </p>
        </div>

        {/* Official Grade Card */}
        <div className="rounded-3xl bg-[#5110f4] text-white p-8 text-center space-y-4">
          <span className="text-xs font-bold text-[#f7de50] uppercase tracking-widest block">
            KARTU HASIL STUDI • MATA KULIAH TUGAS AKHIR (4 SKS)
          </span>

          <div className="flex items-center justify-center gap-6">
            <div>
              <span className="text-xs text-white/80 block mb-1">Skor Numerik</span>
              <span className="text-3xl sm:text-4xl font-extrabold text-white">
                {siakad?.final_numeric_score ?? "-"}
              </span>
            </div>

            <div className="h-12 w-px bg-white/30" />

            <div>
              <span className="text-xs text-white/80 block mb-1">Nilai Huruf Resmi</span>
              <span className="text-5xl sm:text-6xl font-black text-[#f7de50] tracking-tight">
                {siakad?.final_letter_grade || "-"}
              </span>
            </div>
          </div>

          <p className="text-xs text-white/85 max-w-md mx-auto">
            {isPublished
              ? "Nilai telah disahkan dan terbit di Transkrip KHS SIAKAD. Skripsi dinyatakan Lulus."
              : "Nilai telah dihitung otomatis dan sedang menunggu pengesahan digital Ketua Jurusan."}
          </p>
        </div>

        {/* Digital Signature Section & Audit Trail */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#e4dcf5]">
          {/* Digital Signature */}
          <div className="p-5 rounded-2xl border-2 border-dashed border-[#5110f4]/30 bg-[#f8f5ff] flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-white border border-[#e4dcf5] flex items-center justify-center shrink-0">
              <QrCode className="w-10 h-10 text-[#5110f4]" />
            </div>
            <div className="text-xs space-y-1">
              <span className="text-[10px] font-bold text-[#5110f4] uppercase tracking-wider block">
                Digital Signature Certificate
              </span>
              <span className="font-bold text-[#0a0118] block">
                {siakad?.kajur_signed_by?.fullName || "Menunggu Pengesahan Ketua Jurusan"}
              </span>
              <span className="text-[#52456b] text-[11px] block">
                Ketua Jurusan Teknik Informatika UTM
                {siakad?.kajur_signed_by?.identityNumber ? ` • NIP: ${siakad.kajur_signed_by.identityNumber}` : ""}
              </span>
              {isPublished && (
                <span className="text-[10px] text-emerald-700 font-semibold block pt-0.5">
                  Disahkan: {new Date(siakad.khs_published_at).toLocaleString("id-ID")}
                </span>
              )}
            </div>
          </div>

          {/* KPI Duration Audit */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Audit Kontrak Kinerja Proses (KPI)
            </span>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-medium">KPI K9 (Publikasi KHS):</span>
              <span className="font-extrabold text-[#5110f4]">
                {kpi?.k9_working_days ?? 0} Hari Kerja
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-medium">KPI K10 (Total Durasi):</span>
              <span className="font-extrabold text-indigo-700">
                {kpi?.k10_calendar_days ?? 0} Hari Kalender
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block pt-1">
              Start: {new Date(project?.firstTopicSubmittedAt).toLocaleDateString("id-ID")} • End: {isPublished ? new Date(siakad.khs_published_at).toLocaleDateString("id-ID") : "Menunggu"}
            </span>
          </div>
        </div>

        {/* Print / Action Buttons */}
        <div className="pt-4 flex items-center justify-end gap-3 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs hover:shadow-md transition-all flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            Cetak Dokumen KHS
          </button>
        </div>
      </div>
    </div>
  );
}

