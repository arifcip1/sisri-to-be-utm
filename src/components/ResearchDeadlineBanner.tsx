"use client";

import React from "react";
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  ShieldAlert,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

interface ResearchDeadlineBannerProps {
  researchStartedAt?: string | null;
  minDefenseEligibleDate?: string | null;
  maxResearchDeadlineAt?: string | null;
  researchValidatedBySup1At?: string | null;
  researchValidatedBySup2At?: string | null;
  projectStatus: string;
  onOpenChangeTopicModal?: () => void;
}

export default function ResearchDeadlineBanner({
  researchStartedAt,
  minDefenseEligibleDate,
  maxResearchDeadlineAt,
  researchValidatedBySup1At,
  researchValidatedBySup2At,
  projectStatus,
  onOpenChangeTopicModal,
}: ResearchDeadlineBannerProps) {
  if (!researchStartedAt && !maxResearchDeadlineAt && projectStatus !== "EXPIRED_CHANGE_TOPIC") {
    return null;
  }

  const now = new Date();
  const minDate = minDefenseEligibleDate ? new Date(minDefenseEligibleDate) : null;
  const maxDate = maxResearchDeadlineAt ? new Date(maxResearchDeadlineAt) : null;

  // Cek Cooldown 2 Bulan
  const isCooldownPassed = minDate ? now >= minDate : false;
  const cooldownDaysLeft = minDate
    ? Math.max(0, Math.ceil((minDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  // Cek Batas 2 Semester (365 hari / P5)
  const isExpired = maxDate ? now > maxDate || projectStatus === "EXPIRED_CHANGE_TOPIC" : false;
  const deadlineDaysLeft = maxDate
    ? Math.max(0, Math.ceil((maxDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  // Validasi Dospem 1 & 2
  const isSup1Validated = !!researchValidatedBySup1At;
  const isSup2Validated = !!researchValidatedBySup2At;
  const isResearchFullyValidated = isSup1Validated && isSup2Validated;

  return (
    <div className="space-y-4">
      {/* Alert Utama: Jika Expired (P5 Timeout) */}
      {isExpired ? (
        <div className="p-6 rounded-2xl border border-red-300 bg-red-50 text-red-950 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-3 bg-red-100 text-red-700 rounded-xl shrink-0">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-200 text-red-900">
                  P5 Interrupting Boundary Timer
                </span>
                <span className="text-xs text-red-700 font-semibold">Batas 2 Semester Terlampaui</span>
              </div>
              <h3 className="text-base font-bold text-red-950 mt-1">
                Waktu Penelitian Skripsi Telah Kedaluwarsa (&gt; 2 Semester)
              </h3>
              <p className="text-xs text-red-800 mt-1">
                Sesuai aturan akademik, skripsi yang melebihi batas waktu maksimal 2 semester wajib dibatalkan untuk mengajukan topik baru. Kontrak K10 tanggal pengajuan pertama Anda tetap aman dan tidak direset.
              </p>
            </div>
          </div>

          {onOpenChangeTopicModal && (
            <button
              onClick={onOpenChangeTopicModal}
              className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 shrink-0"
            >
              Batalkan & Ganti Topik Baru
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="p-5 rounded-2xl border border-[#5110f4]/25 bg-[#f1ecf9] shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#5110f4]/10 text-[#5110f4]">
                  Monitoring Masa Riset & Kontrol Waktu (P5 | K10)
                </span>
                {deadlineDaysLeft <= 60 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 animate-pulse">
                    Peringatan Waktu Mendekati Batas Akhir
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-slate-900 mt-1">
                Jadwal & Batas Waktu Periode Riset Skripsi
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Batas maksimal penelitian adalah 2 semester (365 hari) sejak kelulusan Seminar Proposal.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {/* Cooldown Pill */}
              <div
                className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs ${
                  isCooldownPassed
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                {isCooldownPassed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Clock className="w-4 h-4 text-amber-600 shrink-0 animate-spin" />
                )}
                <div>
                  <div className="font-bold">
                    {isCooldownPassed
                      ? "Jeda 2 Bulan Lolos"
                      : `Masa Riset Minimal (${cooldownDaysLeft} hari lagi)`}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Syarat minimal sebelum Sidang
                  </div>
                </div>
              </div>

              {/* Deadline 2 Semester Pill */}
              <div className="p-3 rounded-xl border border-[#5110f4]/25 bg-white flex items-center gap-2.5 text-xs">
                <Calendar className="w-4 h-4 text-[#5110f4] shrink-0" />
                <div>
                  <div className="font-bold text-slate-900">
                    Sisa Waktu Riset: {deadlineDaysLeft} Hari
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Batas: {maxDate?.toLocaleDateString("id-ID")}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Validasi Kelayakan Riset oleh Pembimbing */}
          <div className="mt-4 pt-4 border-t border-[#e2d9f8] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200">
              <span className="text-slate-600 font-medium">Validasi Riset Dospem 1:</span>
              <span
                className={`font-bold flex items-center gap-1 ${
                  isSup1Validated ? "text-emerald-700" : "text-amber-600"
                }`}
              >
                {isSup1Validated ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Sudah Divalidasi
                  </>
                ) : (
                  <>
                    <Clock className="w-3.5 h-3.5" />
                    Menunggu Dospem 1
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200">
              <span className="text-slate-600 font-medium">Validasi Riset Dospem 2:</span>
              <span
                className={`font-bold flex items-center gap-1 ${
                  isSup2Validated ? "text-emerald-700" : "text-amber-600"
                }`}
              >
                {isSup2Validated ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Sudah Divalidasi
                  </>
                ) : (
                  <>
                    <Clock className="w-3.5 h-3.5" />
                    Menunggu Dospem 2
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

