"use client";

import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import ResearchDeadlineBanner from "@/components/ResearchDeadlineBanner";
import Link from "next/link";
import {
  Compass,
  Calendar,
  Clock,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  FileText,
  UserCheck,
  RefreshCw,
} from "lucide-react";

export default function RisetMonitoringPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [thesis, setThesis] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [changeTopicModal, setChangeTopicModal] = useState<boolean>(false);
  const [changeTopicReason, setChangeTopicReason] = useState<string>("");
  const [submittingChange, setSubmittingChange] = useState<boolean>(false);

  const fetchData = async () => {
    setLoading(true);
    const token = localStorage.getItem("sisri_token");
    if (!token) return;

    try {
      const headers = { Authorization: `Bearer ${token}` };
      const res = await fetch("/api/v1/siakad/eligibility", { headers });
      const data = await res.json();
      if (data.success && data.data.activeThesisProject) {
        setThesis(data.data.activeThesisProject);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const raw = localStorage.getItem("sisri_user");
    if (raw) {
      setCurrentUser(JSON.parse(raw));
      fetchData();
    }
  }, []);

  const handleChangeTopic = async () => {
    if (!thesis) return;
    setSubmittingChange(true);
    const token = localStorage.getItem("sisri_token");

    try {
      const res = await fetch(`/api/v1/projects/${thesis.id}/change-topic`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: changeTopicReason }),
      });
      const data = await res.json();
      if (data.success) {
        setChangeTopicModal(false);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingChange(false);
    }
  };

  const isCooldownPassed = thesis?.minDefenseEligibleDate
    ? new Date() >= new Date(thesis.minDefenseEligibleDate)
    : false;
  const isResearchFullyValidated =
    !!thesis?.researchValidatedBySup1At && !!thesis?.researchValidatedBySup2At;
  const canRegisterDefense = isCooldownPassed && isResearchFullyValidated;

  return (
    <div className="space-y-8">
      <div className="border-b border-[#e4dcf5] pb-4">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
            Monitoring Periode Riset
          </h1>
          <p className="text-xs text-[#52456b] mt-1">
            Pantau jeda minimal 2 bulan pasca-Sempro, validasi kelayakan riset pembimbing, serta batas maksimal masa penelitian 2 semester.
          </p>
        </div>

        {thesis && (
          <ResearchDeadlineBanner
            researchStartedAt={thesis.researchStartedAt}
            minDefenseEligibleDate={thesis.minDefenseEligibleDate}
            maxResearchDeadlineAt={thesis.maxResearchDeadlineAt}
            researchValidatedBySup1At={thesis.researchValidatedBySup1At}
            researchValidatedBySup2At={thesis.researchValidatedBySup2At}
            projectStatus={thesis.projectStatus}
            onOpenChangeTopicModal={() => setChangeTopicModal(true)}
          />
        )}

        {/* Action Panel: Menuju Sidang Skripsi */}
        {thesis && (
          <div className="bg-white rounded-2xl border border-[#e2d9f8] p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5110f4] bg-[#f8f5ff] px-2.5 py-0.5 rounded-full">
                Kesiapan Pendaftaran Sidang Skripsi
              </span>
              <h3 className="text-lg font-bold text-slate-900">
                {canRegisterDefense
                  ? "Seluruh Prasyarat Sidang Skripsi Terpenuhi!"
                  : "Menunggu Pemenuhan Prasyarat Waktu & Validasi Riset"}
              </h3>
              <p className="text-xs text-slate-600">
                Pendaftaran Sidang membutuhkan jeda minimal 2 bulan sejak Sempro, validasi riset lengkap Dospem 1 & 2, dan status KRS Skripsi aktif di SIAKAD.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Link
                href="/mahasiswa/bimbingan"
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                Catat Bimbingan Riset
              </Link>

              {canRegisterDefense ? (
                <Link
                  href="/mahasiswa/sidang"
                  className="px-5 py-2.5 rounded-xl bg-[#5110f4] hover:bg-[#4209cf] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs"
                >
                  Daftar Sidang Sekarang
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <button
                  disabled
                  className="px-5 py-2.5 rounded-xl bg-slate-200 text-slate-400 text-xs font-semibold cursor-not-allowed flex items-center justify-center gap-2"
                >
                  Pendaftaran Sidang Belum Terbuka
                </button>
              )}
            </div>
          </div>
        )}

      {/* Modal Batalkan & Ganti Topik */}
      {changeTopicModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Batalkan & Ajukan Topik Baru
            </h3>
            <p className="text-xs text-slate-600">
              Tindakan ini akan mengembalikan status ke <strong>TOPIC_SUBMISSION</strong>. Sesuai kontrak K10, tanggal pengajuan pertama Anda tetap dicatat untuk evaluasi total lama studi.
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase mb-1">
                Alasan Penggantian Topik
              </label>
              <textarea
                value={changeTopicReason}
                onChange={(e) => setChangeTopicReason(e.target.value)}
                rows={3}
                placeholder="Tuliskan kendala riset atau alasan timeout 2 semester..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5110f4]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setChangeTopicModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={handleChangeTopic}
                disabled={submittingChange}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-50"
              >
                {submittingChange ? "Memproses..." : "Konfirmasi Ganti Topik"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

