"use client";

import React, { useState, useEffect } from "react";
import {
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { RevisionRubricModal } from "@/components/RevisionRubricModal";
import { formatApprovalStatus } from "@/lib/status-labels";

export default function DosenValidasiRevisiPage() {
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [revisions, setRevisions] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeStageFilter, setActiveStageFilter] = useState<"ALL" | "SEMPRO" | "SIDANG">("ALL");
  const [selectedCycleForModal, setSelectedCycleForModal] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("sisri_token");
      const rawUser = localStorage.getItem("sisri_user");
      if (rawUser) {
        setCurrentUser(JSON.parse(rawUser));
      }

      const res = await fetch("/api/v1/revisions", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      setRevisions(data.data?.revisions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredRevisions = revisions.filter((rev) => {
    const student = rev.academicEvent?.thesisProject?.student;
    const studentName = student?.fullName || "";
    const matchesSearch =
      !searchQuery ||
      studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student?.identityNumber?.includes(searchQuery) ||
      rev.academicEvent?.thesisProject?.currentTitle?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStage =
      activeStageFilter === "ALL" || rev.revisionStage === activeStageFilter;

    return matchesSearch && matchesStage;
  });

  return (
    <div className="space-y-6">
      {/* Header Bersih */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e4dcf5] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0118] tracking-tight">
            Validasi Rubrik Revisi
          </h1>
          <p className="text-xs text-[#52456b] mt-1">
            Daftar naskah revisi Sempro dan Sidang mahasiswa di mana Anda ditugaskan sebagai Dewan Penguji.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e4dcf5] bg-white text-xs font-semibold text-[#0a0118] hover:bg-[#f1ecf9] transition self-start"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#5110f4]" />
          Muat Ulang
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-[#e4dcf5] p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#52456b]" />
          <input
            type="text"
            placeholder="Cari nama mahasiswa, NIM, atau judul..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-[#e4dcf5] focus:outline-none focus:ring-2 focus:ring-[#5110f4]/30 text-[#0a0118]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {(["ALL", "SEMPRO", "SIDANG"] as const).map((stage) => {
            const count =
              stage === "ALL"
                ? revisions.length
                : revisions.filter((r) => r.revisionStage === stage).length;
            const label =
              stage === "ALL" ? "Semua" : stage === "SEMPRO" ? "Revisi Sempro" : "Revisi Sidang";
            return (
              <button
                key={stage}
                type="button"
                onClick={() => setActiveStageFilter(stage)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                  activeStageFilter === stage
                    ? "bg-[#5110f4] text-white"
                    : "bg-[#f1ecf9] text-[#52456b] hover:text-[#0a0118]"
                }`}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Daftar Revisi */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#52456b]">
          <Loader2 className="w-6 h-6 animate-spin text-[#5110f4]" />
          Memuat daftar revisi...
        </div>
      ) : filteredRevisions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#e4dcf5] p-12 text-center space-y-2">
          <ShieldCheck className="w-8 h-8 text-[#52456b]/40 mx-auto" />
          <p className="text-sm font-bold text-[#0a0118]">Tidak ada antrean revisi untuk Anda</p>
          <p className="text-xs text-[#52456b] max-w-md mx-auto">
            Halaman ini hanya menampilkan naskah revisi mahasiswa di mana Anda terdaftar sebagai penguji.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredRevisions.map((rev) => {
            const student = rev.academicEvent?.thesisProject?.student;
            const studentName = student?.fullName || "Mahasiswa";
            const thesisTitle = rev.academicEvent?.thesisProject?.currentTitle || "-";

            const approvals = rev.approvals || [];
            const myApproval = approvals.find((a: any) => a.examinerId === currentUser?.id);
            const myStatus = myApproval?.approvalStatus || "PENDING";
            const isCycleComplete = rev.cycleDecisionStatus === "APPROVED_COMPLETE";
            const isCycleRejected = rev.cycleDecisionStatus === "REJECTED_NEEDS_REWORK";
            const canValidate = !isCycleComplete && !isCycleRejected && myStatus === "PENDING";

            const pendingOtherExaminers = approvals
              .filter((a: any) => a.examinerId !== currentUser?.id && a.approvalStatus === "PENDING")
              .map((a: any) => a.examiner?.fullName)
              .filter(Boolean);

            return (
              <div
                key={rev.id}
                className="bg-white rounded-2xl border border-[#e4dcf5] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top Bar */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-[#f1ecf9] text-[#5110f4]">
                        {rev.revisionStage === "SEMPRO" ? "Revisi Sempro" : "Revisi Sidang"}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#fde4d9] text-[#0a0118]">
                        Siklus #{rev.cycleNumber}
                      </span>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isCycleComplete
                          ? "bg-emerald-100 text-emerald-800"
                          : isCycleRejected
                          ? "bg-red-100 text-red-800"
                          : "bg-[#f7de50] text-[#0a0118]"
                      }`}
                    >
                      {formatApprovalStatus(rev.cycleDecisionStatus)}
                    </span>
                  </div>

                  {/* Info Mahasiswa */}
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0a0118]">{studentName}</h3>
                    <p className="text-[11px] font-mono text-[#52456b]">
                      NIM: {student?.identityNumber || "-"}
                    </p>
                    <p className="text-xs font-semibold text-[#0a0118] mt-1.5 line-clamp-2">
                      {thesisTitle}
                    </p>
                  </div>

                  {/* Catatan Mahasiswa */}
                  {rev.studentChangeLog && (
                    <div className="p-3 rounded-xl bg-[#f8f5ff] border border-[#e4dcf5] text-xs text-[#0a0118]">
                      <span className="text-[10px] font-bold text-[#52456b] uppercase block mb-0.5">
                        Catatan Perubahan Mahasiswa
                      </span>
                      <p className="line-clamp-2">{rev.studentChangeLog}</p>
                    </div>
                  )}

                  {/* Status Masing-Masing Penguji */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-bold text-[#52456b] uppercase block">
                      Progres Persetujuan Dewan Penguji ({approvals.filter((a: any) => a.approvalStatus === "APPROVED").length}/{approvals.length})
                    </span>
                    <div className="space-y-1">
                      {approvals.map((app: any) => {
                        const isMe = app.examinerId === currentUser?.id;
                        return (
                          <div
                            key={app.id}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs border ${
                              isMe
                                ? "bg-[#f8f5ff] border-[#5110f4]/30"
                                : "bg-white border-[#e4dcf5]"
                            }`}
                          >
                            <span className="font-semibold text-[#0a0118] truncate pr-2">
                              {app.examiner?.fullName || "Penguji"} {isMe ? "(Anda)" : ""}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                app.approvalStatus === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : app.approvalStatus === "RETURNED_FOR_REVISION"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-[#f7de50] text-[#0a0118]"
                              }`}
                            >
                              {formatApprovalStatus(app.approvalStatus)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Footer Aksi */}
                <div className="pt-3 border-t border-[#e4dcf5] flex flex-wrap items-center justify-between gap-3">
                  <a
                    href={rev.revisedFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5110f4] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Lihat Naskah PDF
                  </a>

                  {canValidate ? (
                    <button
                      type="button"
                      onClick={() => setSelectedCycleForModal(rev)}
                      className="px-4 py-2 rounded-xl bg-[#5110f4] hover:bg-[#4209cf] text-white text-xs font-bold transition flex items-center gap-1.5"
                    >
                      <ClipboardCheck className="w-4 h-4" />
                      Periksa Rubrik
                    </button>
                  ) : myStatus === "APPROVED" && !isCycleComplete ? (
                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Anda Sudah Menyetujui
                      </span>
                      {pendingOtherExaminers.length > 0 && (
                        <span className="block text-[10px] text-[#52456b] mt-1">
                          Menunggu: {pendingOtherExaminers.join(", ")}
                        </span>
                      )}
                    </div>
                  ) : isCycleComplete ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Disetujui Lengkap
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-100 text-red-800 text-xs font-bold">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Dikembalikan ke Mahasiswa
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Rubrik 4 Kriteria */}
      {selectedCycleForModal && (
        <RevisionRubricModal
          isOpen={!!selectedCycleForModal}
          onClose={() => setSelectedCycleForModal(null)}
          cycleId={selectedCycleForModal.id}
          stage={selectedCycleForModal.revisionStage}
          cycleNumber={selectedCycleForModal.cycleNumber}
          studentName={
            selectedCycleForModal.academicEvent?.thesisProject?.student?.fullName || "Mahasiswa"
          }
          studentNim={
            selectedCycleForModal.academicEvent?.thesisProject?.student?.identityNumber || "-"
          }
          thesisTitle={selectedCycleForModal.academicEvent?.thesisProject?.currentTitle || "-"}
          fileUrl={selectedCycleForModal.revisedFileUrl}
          changeLog={selectedCycleForModal.studentChangeLog}
          onSuccess={() => {
            fetchData();
          }}
        />
      )}
    </div>
  );
}
