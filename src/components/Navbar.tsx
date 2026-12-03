"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap,
  LogOut,
  ChevronDown,
  Sparkles,
  BookOpen,
  FileText,
  Clock,
  Layers,
  BarChart3,
  CheckCircle,
  Calendar,
  Home,
  GitMerge,
  Award,
  ShieldCheck,
} from "lucide-react";

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [demoUsers, setDemoUsers] = useState<any[]>([]);
  const [showSwitcher, setShowSwitcher] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Read user from localStorage
    const saved = localStorage.getItem("sisri_user");
    if (saved) {
      try {
        setCurrentUser(JSON.parse(saved));
      } catch {}
    }

    // Fetch demo users for switcher
    fetch("/api/v1/auth/login")
      .then((res) => res.json())
      .then((res) => {
        if (res.data?.users) {
          setDemoUsers(res.data.users);
        }
      })
      .catch(() => {});
  }, []);

  const handleQuickLogin = async (identityNumber: string) => {
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identity_number: identityNumber,
          password: "password123",
        }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem("sisri_token", data.data.token);
        localStorage.setItem("sisri_user", JSON.stringify(data.data.user));
        setCurrentUser(data.data.user);
        setShowSwitcher(false);

        // Redirect based on role
        if (data.data.user.role === "MAHASISWA") {
          router.push("/mahasiswa/dashboard");
        } else if (data.data.user.role === "DOSEN") {
          router.push("/dosen/antrean-validasi");
        } else if (data.data.user.role === "KAPRODI") {
          router.push("/kaprodi/persetujuan");
        } else if (data.data.user.role === "KAJUR") {
          router.push("/kajur/pengesahan-khs");
        } else {
          router.push("/admin/manajemen-jadwal");
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("sisri_token");
    localStorage.removeItem("sisri_user");
    document.cookie = "sisri_token=; path=/; max-age=0;";
    setCurrentUser(null);
    router.push("/login");
  };

  const role = mounted ? currentUser?.role : null;

  return (
    <nav
      className="bg-[#5110f4] text-white sticky top-0 z-50 shadow-md border-b border-primary/30"
      suppressHydrationWarning
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Brand & Left Navigation */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-[#5110f4] flex items-center justify-center text-white shadow-sm ring-1 ring-white/20 group-hover:scale-105 transition-transform">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="font-extrabold text-base text-white block leading-none tracking-tight">
                  SISRI <span className="text-cyan-300">To-Be</span>
                </span>
                <span className="text-[10px] text-blue-200/80 block font-medium mt-0.5">
                  Universitas Trunojoyo Madura • Kelompok 8
                </span>
              </div>
            </Link>

            {/* Role Nav Links (Academic Blue Theme) */}
            {mounted && currentUser && (
              <div className="hidden lg:flex items-center gap-1 text-xs font-semibold">
                {role === "MAHASISWA" && (
                  <>
                    <Link
                      href="/mahasiswa/dashboard"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/mahasiswa/dashboard"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Home className="w-3.5 h-3.5 text-blue-300" />
                      Dashboard
                    </Link>
                    <Link
                      href="/mahasiswa/inisiasi-topik"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/mahasiswa/inisiasi-topik"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5 text-blue-300" />
                      1. Inisiasi Topik
                    </Link>
                    <Link
                      href="/mahasiswa/bimbingan"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/mahasiswa/bimbingan"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5 text-blue-300" />
                      2. Buku Bimbingan
                    </Link>
                    <Link
                      href="/mahasiswa/sempro"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/mahasiswa/sempro"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <GitMerge className="w-3.5 h-3.5 text-blue-300" />
                      3. Sempro (P3)
                    </Link>
                    <Link
                      href="/mahasiswa/riset-monitoring"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/mahasiswa/riset-monitoring"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 text-blue-300" />
                      4. Riset & Waktu (P5)
                    </Link>
                    <Link
                      href="/mahasiswa/sidang"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/mahasiswa/sidang"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5 text-blue-300" />
                      5. Sidang (P6)
                    </Link>
                    <Link
                      href="/mahasiswa/revisi-sempro"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/mahasiswa/revisi-sempro"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-300" />
                      6. Revisi Sempro
                    </Link>
                    <Link
                      href="/mahasiswa/revisi-sidang"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/mahasiswa/revisi-sidang"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-300" />
                      7. Revisi Sidang
                    </Link>
                    <Link
                      href="/mahasiswa/khs-nilai"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/mahasiswa/khs-nilai"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Award className="w-3.5 h-3.5 text-cyan-300" />
                      8. Nilai KHS
                    </Link>
                  </>
                )}

                {role === "DOSEN" && (
                  <>
                    <Link
                      href="/dosen/antrean-validasi"
                      className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/dosen/antrean-validasi"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 text-blue-300" />
                      Antrean Validasi (P1 & P2)
                    </Link>
                    <Link
                      href="/dosen/validasi-revisi"
                      className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/dosen/validasi-revisi"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
                      Validasi Rubrik Revisi (P4 & P7)
                    </Link>
                    <Link
                      href="/dosen/penilaian-sidang"
                      className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/dosen/penilaian-sidang"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Award className="w-3.5 h-3.5 text-emerald-400" />
                      Penilaian Sidang (P8)
                    </Link>
                  </>
                )}

                {role === "KAPRODI" && (
                  <>
                    <Link
                      href="/kaprodi/persetujuan"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/kaprodi/persetujuan"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                      Persetujuan Kaprodi
                    </Link>
                    <Link
                      href="/kaprodi/dashboard-kpi"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/kaprodi/dashboard-kpi"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-cyan-300" />
                      Dashboard KPI K1-K10
                    </Link>
                  </>
                )}

                {role === "KAJUR" && (
                  <Link
                    href="/kajur/pengesahan-khs"
                    className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                      pathname === "/kajur/pengesahan-khs"
                        ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                        : "text-blue-200 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                    Pengesahan Digital KHS SIAKAD
                  </Link>
                )}

                {role === "ADMIN_PRODI" && (
                  <>
                    <Link
                      href="/admin/manajemen-jadwal"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/admin/manajemen-jadwal"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5 text-blue-300" />
                      Manajemen Jadwal & Ruangan
                    </Link>
                    <Link
                      href="/admin/master-kalender-timer"
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                        pathname === "/admin/master-kalender-timer"
                          ? "bg-blue-800 text-white shadow-xs font-bold ring-1 ring-blue-600/50"
                          : "text-blue-200 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 text-blue-300" />
                      Master Kalender & SLA Worker
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right Navigation: Demo Switcher & User Profile */}
          <div className="flex items-center gap-3">
            {/* Demo Quick-Login Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSwitcher(!showSwitcher)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 transition shadow-sm border border-amber-300"
                suppressHydrationWarning
              >
                <Sparkles className="w-3.5 h-3.5 text-slate-900" />
                <span className="hidden sm:inline">Demo Switcher</span>
                <span className="sm:hidden">Demo</span>
                <ChevronDown className="w-3 h-3 text-slate-900" />
              </button>

              {showSwitcher && (
                <div className="absolute right-0 mt-2 w-80 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 max-h-96 overflow-y-auto animate-in fade-in zoom-in-95">
                  <div className="px-3.5 py-1.5 text-[11px] font-bold text-slate-400 uppercase border-b border-slate-100 flex items-center justify-between">
                    <span>Ganti Akun Demo (1-Click)</span>
                    <span className="text-[10px] text-[#5110f4] font-semibold">Kelompok 8</span>
                  </div>
                  {demoUsers.map((u) => (
                    <button
                      type="button"
                      key={u.id}
                      onClick={() => handleQuickLogin(u.identityNumber)}
                      className={`w-full text-left px-3.5 py-2.5 text-xs hover:bg-[#f8f5ff] transition border-b border-slate-100 flex items-start justify-between ${
                        currentUser?.id === u.id ? "bg-[#f8f5ff]/90 font-bold" : ""
                      }`}
                      suppressHydrationWarning
                    >
                      <div>
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          {u.fullName}
                          {currentUser?.id === u.id && (
                            <span className="text-[10px] bg-[#5110f4] text-white px-1.5 py-0.2 rounded font-bold">
                              Aktif
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {u.identityNumber} • {u.role}
                        </div>
                      </div>
                      <span className="text-[10px] uppercase font-bold text-[#5110f4] bg-[#5110f4]/10/70 px-1.5 py-0.5 rounded">
                        {u.role}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* User Info / Profile */}
            {mounted && currentUser ? (
              <div className="flex items-center gap-3 pl-3 border-l border-[#5110f4]">
                <div className="text-right hidden sm:block">
                  <span className="block text-xs font-bold text-white leading-tight">
                    {currentUser.full_name || currentUser.fullName}
                  </span>
                  <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-800 text-cyan-200 border border-blue-700 mt-0.5">
                    {currentUser.role}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Logout"
                  className="p-2 text-blue-200 hover:text-white hover:bg-white/10 rounded-xl transition"
                  suppressHydrationWarning
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="px-4 py-1.5 rounded-xl bg-[#5110f4] text-white text-xs font-bold hover:bg-[#f8f5ff]0 transition shadow-sm"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
