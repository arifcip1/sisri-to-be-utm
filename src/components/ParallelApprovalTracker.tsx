"use client";

import React from "react";
import {
  CheckCircle2,
  Clock,
  XCircle,
  GitMerge,
  Sparkles,
  Calendar,
  MapPin,
  Users,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

interface ParallelApprovalTrackerProps {
  eventType: "SEMPRO" | "SIDANG";
  systemPrereqValid: boolean;
  prereqVerifiedAt?: string | null;
  prereqTitle?: string;
  sup1: {
    name: string;
    status: string;
    approvedAt?: string | null;
  };
  sup2: {
    name: string;
    status: string;
    approvedAt?: string | null;
  };
  kaprodi: {
    status: string;
    approvedAt?: string | null;
  };
  schedule?: {
    scheduledStartAt: string;
    scheduledEndAt: string;
    roomName: string;
    roomCode: string;
    examiners?: Array<{
      fullName: string;
      role: string;
    }>;
  } | null;
}

export default function ParallelApprovalTracker({
  eventType,
  systemPrereqValid,
  prereqVerifiedAt,
  prereqTitle = "Verifikasi Berkas & Syarat Sistem",
  sup1,
  sup2,
  kaprodi,
  schedule,
}: ParallelApprovalTrackerProps) {
  const isSup1Approved = sup1.status === "APPROVED";
  const isSup2Approved = sup2.status === "APPROVED";
  const isKaprodiApproved = kaprodi.status === "APPROVED";

  const isAllApproved =
    systemPrereqValid && isSup1Approved && isSup2Approved && isKaprodiApproved;

  const countApproved =
    (systemPrereqValid ? 1 : 0) +
    (isSup1Approved ? 1 : 0) +
    (isSup2Approved ? 1 : 0) +
    (isKaprodiApproved ? 1 : 0);

  return (
    <div className="bg-white rounded-2xl border border-[#e2d9f8] shadow-sm overflow-hidden">
      {/* Header Tracker */}
      <div className="bg-[#5110f4] p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[11px] font-bold uppercase tracking-wider text-purple-100 flex items-center gap-1">
              <GitMerge className="w-3.5 h-3.5" />
              BPMN Parallel Gateway (+) & ACID Auto-Scheduling
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-bold mt-1 text-white">
            Status Persetujuan Paralel {eventType === "SEMPRO" ? "Seminar Proposal" : "Sidang Skripsi"}
          </h3>
          <p className="text-xs text-purple-100/90 mt-0.5">
            Sistem otomatis mengalokasikan ruangan dan dosen penguji seketika seluruh cabang paralel disetujui.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-xs px-3.5 py-2 rounded-xl shrink-0 border border-white/20">
          <span className="text-xs font-semibold text-purple-100">Progres Cabang:</span>
          <span className="text-sm font-extrabold text-white">
            {countApproved} / 4 Terpenuhi
          </span>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Branches Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Cabang 1: Sistem */}
          <div
            className={`p-4 rounded-xl border transition-all ${
              systemPrereqValid
                ? "bg-[#f8f5ff]/50 border-[#5110f4]/25 text-blue-900"
                : "bg-slate-50 border-slate-200 text-slate-500"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#5110f4]/10 text-[#5110f4]">
                Cabang 1: Sistem
              </span>
              {systemPrereqValid ? (
                <CheckCircle2 className="w-5 h-5 text-[#5110f4]" />
              ) : (
                <Clock className="w-5 h-5 text-slate-400" />
              )}
            </div>
            <h4 className="text-xs font-bold text-slate-900">{prereqTitle}</h4>
            <p className="text-[11px] text-slate-600 mt-1">
              {systemPrereqValid
                ? "Syarat valid dan lolos verifikasi sistem"
                : "Sedang dalam validasi prasyarat"}
            </p>
            {prereqVerifiedAt && (
              <span className="text-[10px] text-[#5110f4] font-semibold block mt-2">
                Terverifikasi: {new Date(prereqVerifiedAt).toLocaleDateString("id-ID")}
              </span>
            )}
          </div>

          {/* Cabang 2: Dospem 1 */}
          <div
            className={`p-4 rounded-xl border transition-all ${
              isSup1Approved
                ? "bg-emerald-50/60 border-emerald-200 text-emerald-900"
                : sup1.status === "REJECTED"
                ? "bg-red-50 border-red-200 text-red-900"
                : "bg-amber-50/50 border-amber-200 text-amber-900"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                  isSup1Approved
                    ? "bg-emerald-100 text-emerald-800"
                    : sup1.status === "REJECTED"
                    ? "bg-red-100 text-red-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                Cabang 2A: Dospem 1
              </span>
              {isSup1Approved ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : sup1.status === "REJECTED" ? (
                <XCircle className="w-5 h-5 text-red-600" />
              ) : (
                <Clock className="w-5 h-5 text-amber-500 animate-pulse" />
              )}
            </div>
            <h4 className="text-xs font-bold text-slate-900">{sup1.name}</h4>
            <p className="text-[11px] text-slate-600 mt-1">
              Status: <strong>{sup1.status}</strong>
            </p>
            {sup1.approvedAt && (
              <span className="text-[10px] text-emerald-700 font-semibold block mt-2">
                Disetujui: {new Date(sup1.approvedAt).toLocaleDateString("id-ID")}
              </span>
            )}
          </div>

          {/* Cabang 3: Dospem 2 */}
          <div
            className={`p-4 rounded-xl border transition-all ${
              isSup2Approved
                ? "bg-emerald-50/60 border-emerald-200 text-emerald-900"
                : sup2.status === "REJECTED"
                ? "bg-red-50 border-red-200 text-red-900"
                : "bg-amber-50/50 border-amber-200 text-amber-900"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                  isSup2Approved
                    ? "bg-emerald-100 text-emerald-800"
                    : sup2.status === "REJECTED"
                    ? "bg-red-100 text-red-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                Cabang 2B: Dospem 2
              </span>
              {isSup2Approved ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : sup2.status === "REJECTED" ? (
                <XCircle className="w-5 h-5 text-red-600" />
              ) : (
                <Clock className="w-5 h-5 text-amber-500 animate-pulse" />
              )}
            </div>
            <h4 className="text-xs font-bold text-slate-900">{sup2.name}</h4>
            <p className="text-[11px] text-slate-600 mt-1">
              Status: <strong>{sup2.status}</strong>
            </p>
            {sup2.approvedAt && (
              <span className="text-[10px] text-emerald-700 font-semibold block mt-2">
                Disetujui: {new Date(sup2.approvedAt).toLocaleDateString("id-ID")}
              </span>
            )}
          </div>

          {/* Cabang 4: Kaprodi */}
          <div
            className={`p-4 rounded-xl border transition-all ${
              isKaprodiApproved
                ? "bg-emerald-50/60 border-emerald-200 text-emerald-900"
                : kaprodi.status === "REJECTED"
                ? "bg-red-50 border-red-200 text-red-900"
                : "bg-amber-50/50 border-amber-200 text-amber-900"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                  isKaprodiApproved
                    ? "bg-emerald-100 text-emerald-800"
                    : kaprodi.status === "REJECTED"
                    ? "bg-red-100 text-red-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                Cabang 2C: Kaprodi
              </span>
              {isKaprodiApproved ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : kaprodi.status === "REJECTED" ? (
                <XCircle className="w-5 h-5 text-red-600" />
              ) : (
                <Clock className="w-5 h-5 text-amber-500 animate-pulse" />
              )}
            </div>
            <h4 className="text-xs font-bold text-slate-900">Koordinator Program Studi</h4>
            <p className="text-[11px] text-slate-600 mt-1">
              Status: <strong>{kaprodi.status}</strong>
            </p>
            {kaprodi.approvedAt && (
              <span className="text-[10px] text-emerald-700 font-semibold block mt-2">
                Disetujui: {new Date(kaprodi.approvedAt).toLocaleDateString("id-ID")}
              </span>
            )}
          </div>
        </div>

        {/* Parallel Join Execution Result Banner */}
        {schedule ? (
          <div className="rounded-xl border border-emerald-200 bg-[#ecfdf5] p-5 shadow-xs">
            <div className="flex items-center gap-2 mb-3">
              <span className="p-1 rounded bg-emerald-600 text-white">
                <Sparkles className="w-4 h-4" />
              </span>
              <h4 className="text-sm font-bold text-emerald-950">
                Parallel Join (+) Selesai: Jadwal & Penguji Otomatis Terbit!
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-white/80 border border-emerald-100">
                <Calendar className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-500 font-medium block">Waktu Pelaksanaan</span>
                  <strong className="text-slate-900 font-bold block">
                    {new Date(schedule.scheduledStartAt).toLocaleDateString("id-ID", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </strong>
                  <span className="text-slate-600">
                    Pukul{" "}
                    {new Date(schedule.scheduledStartAt).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    -{" "}
                    {new Date(schedule.scheduledEndAt).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    WIB
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-white/80 border border-emerald-100">
                <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-500 font-medium block">Ruangan Ujian</span>
                  <strong className="text-slate-900 font-bold block">{schedule.roomName}</strong>
                  <span className="text-slate-600">Kode: {schedule.roomCode}</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-white/80 border border-emerald-100">
                <Users className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-500 font-medium block">Dewan Penguji yang Ditugaskan</span>
                  {schedule.examiners && schedule.examiners.length > 0 ? (
                    <div className="space-y-0.5 mt-0.5">
                      {schedule.examiners.map((ex, i) => (
                        <div key={i} className="text-slate-900 font-semibold text-[11px]">
                          • {ex.fullName} ({ex.role.replace(/_/g, " ")})
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-slate-500 italic">2 Dosen Penguji Dialokasikan</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-[#5110f4]/25 bg-[#f8f5ff]/40 p-4 text-xs text-blue-900 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[#5110f4]/10 text-[#5110f4] shrink-0">
                <Clock className="w-4 h-4 animate-spin" />
              </div>
              <div>
                <p className="font-bold text-slate-900">Menunggu Seluruh Cabang Paralel Menyetujui</p>
                <p className="text-slate-600 text-[11px] mt-0.5">
                  Begitu Dospem 1, Dospem 2, dan Kaprodi menyelesaikan persetujuan, engine ACID akan mengunci ruangan dan dewan penguji tanpa jeda waktu manual.
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#5110f4] px-3 py-1.5 rounded-lg bg-white border border-[#5110f4]/25 shrink-0">
              {4 - countApproved} Persetujuan Tersisa
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

