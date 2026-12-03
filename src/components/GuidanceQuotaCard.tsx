"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, AlertCircle, ArrowRight, BookOpen, Clock } from "lucide-react";

interface GuidanceQuotaCardProps {
  approvedCount: number;
  requiredCount?: number;
  projectStatus?: string;
  onOpenSubmitModal?: () => void;
}

export default function GuidanceQuotaCard({
  approvedCount,
  requiredCount = 4,
  projectStatus,
  onOpenSubmitModal,
}: GuidanceQuotaCardProps) {
  const isEligible = approvedCount >= requiredCount;
  const progressPercent = Math.min(100, Math.round((approvedCount / requiredCount) * 100));
  const remaining = Math.max(0, requiredCount - approvedCount);

  return (
    <div
      className={`rounded-2xl border p-6 transition-all shadow-sm ${
        isEligible
          ? "border-emerald-200 bg-[#ecfdf5]"
          : "border-amber-200 bg-[#fde4d9]/60"
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div
            className={`p-3.5 rounded-xl flex items-center justify-center shrink-0 ${
              isEligible ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
            }`}
          >
            {isEligible ? (
              <CheckCircle2 className="w-8 h-8" />
            ) : (
              <Clock className="w-8 h-8" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                  isEligible
                    ? "bg-emerald-200/70 text-emerald-800"
                    : "bg-amber-200/70 text-amber-800"
                }`}
              >
                {isEligible ? "Syarat Sempro Terpenuhi" : "Syarat Minimal Belum Terpenuhi"}
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Solusi Masalah P2 & Guard State Sempro
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-1">
              Progres Bimbingan Pra-Sempro: {approvedCount} dari {requiredCount} Sesi Disetujui
            </h3>
            <p className="text-sm text-slate-600 mt-0.5">
              {isEligible
                ? "Selamat! Anda telah memenuhi kuota minimal 4 bimbingan yang di-ACC oleh Dosen Pembimbing. Pintu pendaftaran Seminar Proposal kini terbuka."
                : `Anda memerlukan ${remaining} sesi bimbingan lagi yang berstatus disetujui (APPROVED) oleh Dosen Pembimbing sebelum dapat mendaftar Seminar Proposal.`}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
          {onOpenSubmitModal && (
            <button
              onClick={onOpenSubmitModal}
              className="w-full sm:w-auto px-4 py-2.5 bg-[#5110f4] hover:bg-[#4209cf] text-white text-sm font-semibold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              Catat Bimbingan Baru
            </button>
          )}

          {isEligible && (
            <Link
              href="/mahasiswa/sempro"
              className="w-full sm:w-auto px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
            >
              Daftar Sempro Sekarang
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {/* Progress Bar Visual */}
      <div className="mt-5 pt-4 border-t border-slate-100">
        <div className="flex justify-between items-center text-xs font-semibold text-slate-700 mb-1.5">
          <span>Target Kelayakan: Minimal 4 Log Bimbingan Berstatus ACC</span>
          <span className={isEligible ? "text-emerald-700" : "text-amber-700"}>
            {progressPercent}% Terpenuhi ({approvedCount}/{requiredCount})
          </span>
        </div>
        <div className="w-full h-3 bg-slate-200/80 rounded-full overflow-hidden p-0.5">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${
              isEligible
                ? "bg-emerald-600"
                : "bg-[#f9a380]"
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Milestone Steps */}
        <div className="grid grid-cols-4 gap-2 mt-2">
          {[1, 2, 3, 4].map((step) => {
            const isDone = approvedCount >= step;
            return (
              <div
                key={step}
                className={`text-center py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  isDone
                    ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                    : "bg-slate-50 border-slate-200 text-slate-400"
                }`}
              >
                Sesi {step} {isDone ? "✓" : "○"}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

