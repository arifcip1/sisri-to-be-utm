"use client";

import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import {
  Calendar,
  MapPin,
  Users,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Search,
  UserCheck,
  UserX,
  Clock,
  Layers,
  ArrowRight,
} from "lucide-react";

export default function AdminManajemenJadwalPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [lecturers, setLecturers] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Replace Examiner Modal
  const [replaceModal, setReplaceModal] = useState<{
    eventId: string;
    oldExaminerId: string;
    oldExaminerName: string;
    studentName: string;
    eventTitle: string;
    excludedIds: string[];
  } | null>(null);
  const [newExaminerId, setNewExaminerId] = useState<string>("");
  const [replaceReason, setReplaceReason] = useState<string>("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [submittingReplace, setSubmittingReplace] = useState<boolean>(false);

  const fetchData = async () => {
    setLoading(true);
    const token = localStorage.getItem("sisri_token");
    if (!token) return;

    try {
      const headers = { Authorization: `Bearer ${token}` };

      // 1. Fetch Events
      const resEvents = await fetch("/api/v1/events", { headers });
      const dataEvents = await resEvents.json();
      if (dataEvents.success) {
        setEvents(dataEvents.data.events);
      }

      // 2. Fetch Lecturers for replacement options
      const resLecturers = await fetch("/api/v1/lecturers/availability", { headers });
      const dataLecturers = await resLecturers.json();
      if (dataLecturers.success) {
        setLecturers(dataLecturers.data.lecturers);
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

  const handleExecuteReplace = async () => {
    if (!replaceModal || !newExaminerId) return;
    setSubmittingReplace(true);
    setFeedback(null);
    setModalError(null);
    const token = localStorage.getItem("sisri_token");

    try {
      const res = await fetch(`/api/v1/events/${replaceModal.eventId}/replace-examiner`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          old_examiner_id: replaceModal.oldExaminerId,
          new_examiner_id: newExaminerId,
          reason: replaceReason,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        // Tampilkan pesan error LANGSUNG DI DALAM MODAL agar langsung terbaca!
        setModalError(data.message || "Gagal mengganti dosen penguji.");
      } else {
        setFeedback({
          type: "success",
          message: data.message || "Dosen penguji pengganti berhasil ditetapkan tanpa mengubah jadwal ruangan.",
        });
        setReplaceModal(null);
        setNewExaminerId("");
        setReplaceReason("");
        setModalError(null);
        fetchData();
      }
    } catch {
      setModalError("Terjadi kesalahan jaringan saat menyimpan penggantian penguji.");
    } finally {
      setSubmittingReplace(false);
    }
  };

  const scheduledEvents = events.filter((e) => e.scheduledStartAt !== null);

  return (
    <div className="space-y-6">
      <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#5110f4]/10 text-[#5110f4] text-xs font-bold uppercase tracking-wider">
              Modul 4 & 7 • Admin Program Studi
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Alokasi Ruangan Ujian & Penggantian Penguji Darurat Hari-H
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Manajemen Jadwal, Ruangan & Dewan Penguji
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pantau hasil auto-scheduling ruangan secara bebas bentrok dan tetapkan dosen penguji pengganti secara instan jika ada penguji yang berhalangan hadir.
          </p>
        </div>

        {feedback && (
          <div
            className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${
              feedback.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Master Ruangan Ringkasan */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-[#e2d9f8] shadow-xs flex items-center gap-3.5">
            <div className="p-3 bg-[#5110f4]/10 text-[#5110f4] rounded-xl">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400">Ruangan Aktif</span>
              <div className="text-base font-extrabold text-slate-900">Ruang Sidang Utama FT</div>
              <span className="text-xs text-emerald-700 font-semibold">Siap Digunakan • Kapasitas 20</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#e2d9f8] shadow-xs flex items-center gap-3.5">
            <div className="p-3 bg-indigo-100 text-indigo-700 rounded-xl">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400">Ruangan Aktif</span>
              <div className="text-base font-extrabold text-slate-900">Ruang Seminar Jurusan</div>
              <span className="text-xs text-emerald-700 font-semibold">Siap Digunakan • Kapasitas 15</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#e2d9f8] shadow-xs flex items-center gap-3.5">
            <div className="p-3 bg-teal-100 text-teal-700 rounded-xl">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400">Ruangan Aktif</span>
              <div className="text-base font-extrabold text-slate-900">Laboratorium RPL</div>
              <span className="text-xs text-emerald-700 font-semibold">Siap Digunakan • Kapasitas 30</span>
            </div>
          </div>
        </div>

        {/* Tabel Jadwal Ujian Terjadwal */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#5110f4]" />
              <h3 className="text-sm font-bold text-slate-900">
                Daftar Jadwal Ujian Terjadwal (Auto-Scheduled)
              </h3>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Total {scheduledEvents.length} Acara Terjadwal
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-xs text-slate-500">Memuat jadwal...</div>
          ) : scheduledEvents.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Belum ada jadwal Sempro atau Sidang yang aktif.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {scheduledEvents.map((evt) => (
                <div key={evt.id} className="p-5 hover:bg-slate-50/60 transition space-y-3">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {evt.thesisProject?.student?.fullName} ({evt.thesisProject?.student?.identityNumber})
                        </span>
                        <span className="px-2 py-0.5 rounded font-bold bg-[#f8f5ff] text-[#5110f4] border border-[#5110f4]/25 text-[10px]">
                          {evt.eventType} #{evt.attemptNumber}
                        </span>
                      </div>
                      <p className="text-slate-700 font-medium">{evt.thesisProject?.currentTitle}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-bold text-slate-900">
                        {new Date(evt.scheduledStartAt).toLocaleDateString("id-ID", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                      <div className="text-slate-500 text-[11px]">
                        Pukul{" "}
                        {new Date(evt.scheduledStartAt).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        WIB • {evt.room?.roomName}
                      </div>
                    </div>
                  </div>

                  {/* Examiners List with Emergency Replace Button */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-bold text-slate-700">Dewan Penguji:</span>
                      {evt.examiners?.map((ex: any) => {
                        const isReplaced = ex.attendanceStatus === "ABSENT_REPLACED";
                        return (
                          <div
                            key={ex.id}
                            className={`px-2.5 py-1 rounded-lg border flex items-center gap-2 ${
                              isReplaced
                                ? "bg-red-50 border-red-200 text-red-900 line-through opacity-70"
                                : "bg-white border-slate-200 text-slate-800"
                            }`}
                          >
                            <span>
                              {ex.lecturer?.fullName} ({ex.examinerRole.replace(/_/g, " ")})
                            </span>
                            {!isReplaced && (
                              <button
                                onClick={() => {
                                  const excluded = [
                                    evt.thesisProject?.supervisor1Id,
                                    evt.thesisProject?.supervisor2Id,
                                    ...(evt.examiners || [])
                                      .filter((item: any) => item.attendanceStatus !== "ABSENT_REPLACED")
                                      .map((item: any) => item.lecturerId),
                                  ].filter(Boolean);
                                  setModalError(null);
                                  setNewExaminerId("");
                                  setReplaceReason("");
                                  setReplaceModal({
                                    eventId: evt.id,
                                    oldExaminerId: ex.lecturerId,
                                    oldExaminerName: ex.lecturer?.fullName,
                                    studentName: evt.thesisProject?.student?.fullName,
                                    eventTitle: evt.thesisProject?.currentTitle,
                                    excludedIds: excluded,
                                  });
                                }}
                                title="Ganti penguji darurat hari-H"
                                className="text-[10px] text-red-600 hover:text-red-800 font-bold underline ml-1"
                              >
                                Ganti
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      {/* Modal Penggantian Penguji Darurat Hari-H */}
      {replaceModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserX className="w-5 h-5 text-red-600" />
              Ganti Dosen Penguji Darurat Hari-H
            </h3>
            <div className="text-xs text-[#52456b] space-y-1 bg-[#f8f5ff] p-3 rounded-xl border border-[#e4dcf5]">
              <p>
                Dosen Digantikan: <strong className="text-[#0a0118]">{replaceModal.oldExaminerName}</strong>
              </p>
              <p>
                Mahasiswa: <strong className="text-[#0a0118]">{replaceModal.studentName}</strong>
              </p>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#0a0118] uppercase mb-1">
                Pilih Dosen Penguji Pengganti
              </label>
              <select
                value={newExaminerId}
                onChange={(e) => {
                  setNewExaminerId(e.target.value);
                  setModalError(null);
                }}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#e4dcf5] bg-white focus:outline-none focus:ring-2 focus:ring-[#5110f4]/30 text-[#0a0118]"
              >
                <option value="">-- Pilih Dosen Pengganti (Pembimbing Otomatis Disaring) --</option>
                {lecturers
                  .filter((l) => !replaceModal.excludedIds.includes(l.id))
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.full_name || l.fullName} (Bidang: {l.research_field?.code || "Umum"})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase mb-1">
                Alasan Penggantian
              </label>
              <textarea
                value={replaceReason}
                onChange={(e) => setReplaceReason(e.target.value)}
                rows={2}
                placeholder="Misal: Berhalangan hadir karena tugas mendadak..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5110f4]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setReplaceModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={handleExecuteReplace}
                disabled={!newExaminerId || submittingReplace}
                className="px-5 py-2 rounded-xl bg-[#5110f4] text-white text-xs font-bold hover:bg-[#4209cf] disabled:opacity-50"
              >
                {submittingReplace ? "Menyimpan..." : "Tetapkan Pengganti"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

