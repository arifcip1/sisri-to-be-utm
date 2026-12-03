"use client";

import React, { useState } from "react";
import {
  X,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ClipboardCheck,
  ShieldCheck,
  RotateCcw,
  Loader2,
  ExternalLink,
} from "lucide-react";

export interface RubricCriteria {
  kesesuaian_rumusan_masalah: boolean;
  kelengkapan_metodologi_dan_dataset: boolean;
  tata_tulis_dan_sitasi_jurnal: boolean;
  perbaikan_sesuai_berita_acara: boolean;
}

export interface RevisionRubricModalProps {
  isOpen: boolean;
  onClose: () => void;
  cycleId: string;
  stage: "SEMPRO" | "SIDANG";
  cycleNumber: number;
  studentName: string;
  studentNim: string;
  thesisTitle: string;
  fileUrl: string;
  changeLog?: string;
  onSuccess?: () => void;
}

export function RevisionRubricModal({
  isOpen,
  onClose,
  cycleId,
  stage,
  cycleNumber,
  studentName,
  studentNim,
  thesisTitle,
  fileUrl,
  changeLog,
  onSuccess,
}: RevisionRubricModalProps) {
  const [checklist, setChecklist] = useState<RubricCriteria>({
    kesesuaian_rumusan_masalah: true,
    kelengkapan_metodologi_dan_dataset: true,
    tata_tulis_dan_sitasi_jurnal: true,
    perbaikan_sesuai_berita_acara: true,
  });
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const toggleCriterion = (key: keyof RubricCriteria) => {
    setChecklist((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const checkedCount = Object.values(checklist).filter(Boolean).length;

  const handleSubmit = async (decision: "APPROVED" | "RETURNED_FOR_REVISION") => {
    setLoading(true);
    setErrorMsg("");

    try {
      const endpoint =
        stage === "SIDANG"
          ? `/api/v1/revisions/defense/${cycleId}/validate`
          : `/api/v1/revisions/${cycleId}/validate`;

      const token = localStorage.getItem("sisri_token");

      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          rubric_criteria_checklist: checklist,
          approval_status: decision,
          revision_notes: notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Gagal memproses validasi rubrik.");
      }

      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Terjadi kesalahan sistem saat menyimpan validasi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-[#e2d9f8] max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header - UTM Blue Gradient */}
        <div className="px-6 py-4 bg-[#5110f4] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5110f4]/50 flex items-center justify-center text-cyan-300 ring-1 ring-cyan-400/30">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                Rubrik Validasi Revisi {stage === "SEMPRO" ? "Seminar Proposal" : "Sidang Skripsi"}
              </h3>
              <p className="text-xs text-blue-200">
                Pemeriksaan Siklus #{cycleNumber} • Evaluasi Kualitas & Kepatuhan Berita Acara
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="text-blue-300 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-slate-800 text-sm">
          {errorMsg && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Mahasiswa Info Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider block">
                  Mahasiswa
                </span>
                <span className="font-bold text-slate-900 text-base">{studentName}</span>
                <span className="text-xs text-slate-600 block mt-0.5">NIM: {studentNim}</span>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#5110f4]/10 text-[#5110f4] border border-[#5110f4]/25">
                Siklus #{cycleNumber}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200">
              <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider block">
                Judul Skripsi
              </span>
              <p className="text-xs text-slate-700 font-medium italic mt-0.5">"{thesisTitle}"</p>
            </div>

            {changeLog && (
              <div className="pt-2 border-t border-slate-200">
                <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider block">
                  Matriks Perubahan / Changelog Mahasiswa
                </span>
                <p className="text-xs text-slate-600 mt-1 bg-white p-2.5 rounded-lg border border-slate-200 whitespace-pre-line">
                  {changeLog}
                </p>
              </div>
            )}

            <div className="pt-2 flex items-center justify-between">
              <span className="text-xs text-slate-600 font-medium">Dokumen Naskah Revisi:</span>
              <a
                href={fileUrl || "#"}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg bg-[#f8f5ff] text-[#5110f4] hover:bg-[#5110f4]/10 border border-[#5110f4]/25 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-[#5110f4]" />
                Unduh Naskah Revisi (PDF)
                <ExternalLink className="w-3 h-3 text-blue-500" />
              </a>
            </div>
          </div>

          {/* 4 Standard Rubric Criteria */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#5110f4]" />
                4 Kriteria Rubrik Penilaian Standar
              </label>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {checkedCount} dari 4 Kriteria Terpenuhi
              </span>
            </div>

            <div className="space-y-2">
              {/* Kriteria 1 */}
              <label
                onClick={() => toggleCriterion("kesesuaian_rumusan_masalah")}
                className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                  checklist.kesesuaian_rumusan_masalah
                    ? "bg-[#f8f5ff]/60 border-blue-300 text-blue-950"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checklist.kesesuaian_rumusan_masalah}
                  onChange={() => {}}
                  className="mt-0.5 h-4 w-4 rounded-sm text-[#5110f4] border-slate-300 focus:ring-[#5110f4]"
                />
                <div>
                  <span className="font-semibold block text-xs">
                    1. Kesesuaian Rumusan Masalah & Tujuan Penelitian
                  </span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    Ruang lingkup, pertanyaan penelitian, dan tujuan telah diperjelas sesuai saran penguji.
                  </span>
                </div>
              </label>

              {/* Kriteria 2 */}
              <label
                onClick={() => toggleCriterion("kelengkapan_metodologi_dan_dataset")}
                className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                  checklist.kelengkapan_metodologi_dan_dataset
                    ? "bg-[#f8f5ff]/60 border-blue-300 text-blue-950"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checklist.kelengkapan_metodologi_dan_dataset}
                  onChange={() => {}}
                  className="mt-0.5 h-4 w-4 rounded-sm text-[#5110f4] border-slate-300 focus:ring-[#5110f4]"
                />
                <div>
                  <span className="font-semibold block text-xs">
                    2. Kelengkapan Metodologi & Validitas Dataset
                  </span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    Rancangan arsitektur sistem, algoritma, atau instrumen dataset telah disempurnakan.
                  </span>
                </div>
              </label>

              {/* Kriteria 3 */}
              <label
                onClick={() => toggleCriterion("tata_tulis_dan_sitasi_jurnal")}
                className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                  checklist.tata_tulis_dan_sitasi_jurnal
                    ? "bg-[#f8f5ff]/60 border-blue-300 text-blue-950"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checklist.tata_tulis_dan_sitasi_jurnal}
                  onChange={() => {}}
                  className="mt-0.5 h-4 w-4 rounded-sm text-[#5110f4] border-slate-300 focus:ring-[#5110f4]"
                />
                <div>
                  <span className="font-semibold block text-xs">
                    3. Tata Tulis, Tipografi & Standar Sitasi Jurnal
                  </span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    Format penulisan IEEE/APA, sitasi primer 5 tahun terakhir, dan format lampiran telah rapi.
                  </span>
                </div>
              </label>

              {/* Kriteria 4 */}
              <label
                onClick={() => toggleCriterion("perbaikan_sesuai_berita_acara")}
                className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                  checklist.perbaikan_sesuai_berita_acara
                    ? "bg-[#f8f5ff]/60 border-blue-300 text-blue-950"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checklist.perbaikan_sesuai_berita_acara}
                  onChange={() => {}}
                  className="mt-0.5 h-4 w-4 rounded-sm text-[#5110f4] border-slate-300 focus:ring-[#5110f4]"
                />
                <div>
                  <span className="font-semibold block text-xs">
                    4. Pemenuhan Poin Berita Acara Ujian
                  </span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    Seluruh poin masukan dewan penguji pada berita acara ujian telah dijawab dan diperbaiki.
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Catatan Validasi */}
          <div>
            <label className="font-bold text-slate-900 text-xs block mb-1">
              Catatan Dosen Penguji / Masukan Tambahan:
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tuliskan catatan perbaikan jika ada, atau keterangan persetujuan..."
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5110f4] focus:border-blue-500 text-slate-800"
            />
          </div>
        </div>

        {/* Modal Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-xl transition-colors"
          >
            Batal
          </button>

          <div className="flex items-center gap-2.5">
            {/* Tombol Kembalikan untuk Revisi Ulang */}
            <button
              type="button"
              onClick={() => handleSubmit("RETURNED_FOR_REVISION")}
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs hover:shadow-md transition-all flex items-center gap-1.5"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" />
              )}
              Minta Revisi Ulang
            </button>

            {/* Tombol Setujui Revisi (ACC) */}
            <button
              type="button"
              onClick={() => handleSubmit("APPROVED")}
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs hover:shadow-md transition-all flex items-center gap-1.5"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              Setujui Revisi (ACC)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

