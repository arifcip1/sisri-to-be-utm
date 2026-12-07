"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  Sparkles,
  Lock,
  UserCheck,
  AlertCircle,
  ArrowRight,
  Shield,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [identityNumber, setIdentityNumber] = useState("");
  const [password, setPassword] = useState("password123");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const performLogin = async (idNum: string, pass: string = "password123") => {
    setLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identity_number: idNum,
          password: pass,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMessage(data.message || "Gagal masuk. Periksa kembali NIM/NIP Anda.");
        setLoading(false);
        return;
      }

      localStorage.setItem("sisri_token", data.data.token);
      localStorage.setItem("sisri_user", JSON.stringify(data.data.user));
      window.dispatchEvent(new Event("sisri_auth_change"));

      // Direct based on role
      const role = data.data.user.role;
      if (role === "MAHASISWA") {
        router.push("/mahasiswa/dashboard");
      } else if (role === "DOSEN") {
        router.push("/dosen/antrean-validasi");
      } else if (role === "KAPRODI") {
        router.push("/kaprodi/persetujuan");
      } else if (role === "KAJUR") {
        router.push("/kajur/pengesahan-khs");
      } else {
        router.push("/admin/manajemen-jadwal");
      }
    } catch (err: any) {
      setErrorMessage("Terjadi kesalahan jaringan.");
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(identityNumber, password);
  };

  const quickAccounts = [
    {
      category: "Mahasiswa (Variasi Syarat SIAKAD & Skenario)",
      users: [
        { name: "Ahmad Dani", nim: "210411100001", label: "Mhs Reguler (128 SKS Layak)", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
        { name: "Bagus Pratama", nim: "210411100002", label: "Mhs Kurang SKS (110 SKS - Tolak)", badge: "bg-red-50 text-red-700 border-red-200" },
        { name: "Citra Amelia", nim: "210411100003", label: "Mhs Jalur MBKM Riset (Konversi)", badge: "bg-teal-50 text-teal-700 border-teal-200" },
        { name: "Dimas Prayogo", nim: "210411100004", label: "Mhs Siap Sempro (4 Log ACC)", badge: "bg-purple-50 text-purple-700 border-purple-200" },
        { name: "Eka Saputri", nim: "210411100005", label: "Mhs Siap Sidang (Jeda 2 Bln ACC)", badge: "bg-[#f8f5ff] text-[#5110f4] border-[#5110f4]/25" },
        { name: "Farhan Maulana", nim: "210411100006", label: "Demo Lewat SLA 3 Hari (Merah)", badge: "bg-amber-50 text-amber-700 border-amber-200" },
        { name: "Gilang Ramadhan", nim: "210411100007", label: "Demo Expired 2 Semester (P5)", badge: "bg-rose-50 text-rose-700 border-rose-200" },
      ],
    },
    {
      category: "Dosen Pembimbing & Penguji (9 Dosen — 4 Bidang Keahlian)",
      users: [
        { name: "Dr. Firman Arifin", nim: "197507102000031003", label: "TPL • Dospem / Penguji", badge: "bg-[#f1ecf9] text-[#5110f4] border-[#e2d9f8]" },
        { name: "Gita Indah, M.Kom.", nim: "198308152008121004", label: "TPL • Dospem / Penguji", badge: "bg-[#f1ecf9] text-[#5110f4] border-[#e2d9f8]" },
        { name: "Dr. Eko Prasetyo", nim: "198202022006021002", label: "KK • Dospem / Penguji", badge: "bg-[#fde4d9] text-[#0a0118] border-[#f9a380]" },
        { name: "Dr. Wahyudi Setiawan", nim: "198105102006041009", label: "KK • Dospem / Penguji", badge: "bg-[#fde4d9] text-[#0a0118] border-[#f9a380]" },
        { name: "Drs. Bambang Hariyanto", nim: "198001012005011001", label: "KK • Penguji (Kuota Penuh)", badge: "bg-amber-50 text-amber-800 border-amber-200" },
        { name: "Indah Lestari, M.Eng.", nim: "198411252009122006", label: "NLP • Dospem / Penguji", badge: "bg-purple-50 text-purple-800 border-purple-200" },
        { name: "Dr. Arif Muntasa", nim: "197608122002121007", label: "NLP • Dospem / Penguji", badge: "bg-purple-50 text-purple-800 border-purple-200" },
        { name: "Hendra Susanto, M.Cs.", nim: "197904202005011005", label: "STJ • Dospem / Penguji", badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
        { name: "Dian Rahmawati, M.Kom.", nim: "198603192012122008", label: "STJ • Dospem / Penguji", badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
      ],
    },
    {
      category: "Manajemen & Admin Prodi",
      users: [
        { name: "Dr. Rika Yunitarini", nim: "197805122003121001", label: "Koor. Prodi (Approval & KPI)", badge: "bg-primary/10 text-primary border-primary/25" },
        { name: "Prof. Achmad Jauhari", nim: "197103151998021001", label: "Ketua Jurusan (Sahkan KHS)", badge: "bg-secondary/25 text-[#0a0118] border-secondary/50" },
        { name: "Budi Santoso", nim: "198501012010121002", label: "Admin Prodi (Jadwal & Timer)", badge: "bg-[#f7de50]/40 text-[#0a0118] border-[#e5c422]" },
      ],
    },
  ];

  return (
    <div className="max-w-5xl mx-auto py-8" suppressHydrationWarning>
      {/* Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#5110f4] text-white mb-4">
          <GraduationCap className="w-9 h-9" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0a0118] tracking-tight">
          Sistem Informasi Skripsi (SISRI) To-Be
        </h1>
        <p className="text-muted-foreground mt-2 max-w-xl mx-auto text-sm">
          Portal Administrasi Skripsi Terintegrasi SIAKAD • Program Studi Teknik Informatika, Universitas Trunojoyo Madura (Kelompok 8)
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Login Manual */}
        <div className="lg:col-span-5 bg-white p-6 sm:p-8 rounded-2xl border border-border shadow-xs">
          <h2 className="text-lg font-bold text-[#0a0118] mb-1 flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#5110f4]" />
            Masuk ke Portal
          </h2>
          <p className="text-xs text-muted-foreground mb-6">
            Gunakan NIM mahasiswa atau NIP dosen Anda
          </p>

          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" suppressHydrationWarning>
            <div>
              <label className="block text-xs font-semibold text-[#0a0118] mb-1.5">
                NIM / NIP Identitas
              </label>
              <input
                type="text"
                value={identityNumber}
                onChange={(e) => setIdentityNumber(e.target.value)}
                placeholder="Contoh: 210411100001"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-[#5110f4]/30 focus:border-[#5110f4] text-[#0a0118] transition"
                required
                suppressHydrationWarning
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0a0118] mb-1.5">
                Password (Default: password123)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="password123"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-[#5110f4]/30 focus:border-[#5110f4] text-[#0a0118] transition"
                required
                suppressHydrationWarning
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#5110f4] text-white text-sm font-semibold hover:bg-[#4209cf] transition flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm mt-2"
              suppressHydrationWarning
            >
              {loading ? (
                "Memproses..."
              ) : (
                <>
                  <span>Masuk Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-border text-[11px] text-muted-foreground flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#5110f4] shrink-0" />
            <span>Terlindungi JWT Authentication & Contextual RBAC Engine (VibeSec Guard).</span>
          </div>
        </div>

        {/* Quick Demo Switcher Card */}
        <div className="lg:col-span-7 bg-[#fde4d9]/60 p-6 sm:p-8 rounded-2xl border border-[#f9a380]/50">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#f7de50] text-[#0a0118] flex items-center justify-center font-bold shadow-xs">
                <Sparkles className="w-4 h-4 text-[#0a0118]" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0a0118]">
                  Quick-Login Demo Switcher (1-Click)
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Klik langsung salah satu akun di bawah ini untuk simulasi pengujian & penilaian:
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            {quickAccounts.map((sec, i) => (
              <div key={i}>
                <h4 className="text-xs font-bold text-[#5110f4] uppercase tracking-wider mb-2.5">
                  {sec.category}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sec.users.map((u) => (
                    <button
                      type="button"
                      key={u.nim}
                      onClick={() => performLogin(u.nim)}
                      disabled={loading}
                      className="text-left p-2.5 rounded-xl border border-border bg-white hover:border-[#5110f4] hover:bg-[#f8f5ff] transition flex flex-col justify-between group shadow-2xs"
                      suppressHydrationWarning
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="font-semibold text-xs text-[#0a0118] group-hover:text-[#5110f4] transition">
                          {u.name}
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {u.nim}
                        </span>
                      </div>
                      <span className={`inline-block text-[10px] px-2 py-0.5 rounded-md border font-medium ${u.badge}`}>
                        {u.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
