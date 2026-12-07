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
  CheckCircle2,
  Calendar,
  LayoutDashboard,
  GitMerge,
  Award,
  ShieldCheck,
  UserCheck,
  Menu,
  X,
  User,
  ChevronRight,
  Shield,
  Search,
} from "lucide-react";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [demoUsers, setDemoUsers] = useState<any[]>([]);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [switcherSearch, setSwitcherSearch] = useState("");

  useEffect(() => {
    setMounted(true);

    const readUser = () => {
      const saved = localStorage.getItem("sisri_user");
      if (saved) {
        try {
          setCurrentUser(JSON.parse(saved));
        } catch {
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
    };

    readUser();

    window.addEventListener("storage", readUser);
    window.addEventListener("sisri_auth_change", readUser);

    fetch("/api/v1/auth/login")
      .then((res) => res.json())
      .then((data) => {
        if (data.data?.users) {
          setDemoUsers(data.data.users);
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener("storage", readUser);
      window.removeEventListener("sisri_auth_change", readUser);
    };
  }, [pathname]);

  // Close mobile sidebar on route change
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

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
        setSwitcherSearch("");
        window.dispatchEvent(new Event("sisri_auth_change"));

        let targetUrl = "/admin/manajemen-jadwal";
        if (data.data.user.role === "MAHASISWA") {
          targetUrl = "/mahasiswa/dashboard";
        } else if (data.data.user.role === "DOSEN") {
          targetUrl = "/dosen/antrean-validasi";
        } else if (data.data.user.role === "KAPRODI") {
          targetUrl = "/kaprodi/persetujuan";
        } else if (data.data.user.role === "KAJUR") {
          targetUrl = "/kajur/pengesahan-khs";
        }

        if (pathname !== targetUrl) {
          router.push(targetUrl);
        }
        router.refresh();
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

  let role = mounted ? currentUser?.role : null;
  if (!role && mounted) {
    if (pathname.startsWith("/mahasiswa")) role = "MAHASISWA";
    else if (pathname.startsWith("/dosen")) role = "DOSEN";
    else if (pathname.startsWith("/kaprodi")) role = "KAPRODI";
    else if (pathname.startsWith("/kajur")) role = "KAJUR";
    else if (pathname.startsWith("/admin")) role = "ADMIN_PRODI";
  }
  const isPublicPage = pathname === "/" || pathname === "/login";

  // Navigation Links organized by role
  const getNavSections = () => {
    if (role === "MAHASISWA") {
      return [
        {
          title: "UTAMA",
          items: [
            {
              href: "/mahasiswa/dashboard",
              label: "Dashboard",
              icon: LayoutDashboard,
            },
          ],
        },
        {
          title: "PRA-SEMINAR PROPOSAL",
          items: [
            {
              href: "/mahasiswa/inisiasi-topik",
              label: "Inisiasi Topik",
              icon: FileText,
            },
            {
              href: "/mahasiswa/bimbingan",
              label: "Buku Bimbingan",
              icon: BookOpen,
            },
            {
              href: "/mahasiswa/sempro",
              label: "Seminar Proposal",
              icon: GitMerge,
            },
          ],
        },
        {
          title: "PENELITIAN & SIDANG",
          items: [
            {
              href: "/mahasiswa/riset-monitoring",
              label: "Monitoring Riset",
              icon: Clock,
            },
            {
              href: "/mahasiswa/sidang",
              label: "Sidang Skripsi",
              icon: Layers,
            },
          ],
        },
        {
          title: "REVISI & KELULUSAN",
          items: [
            {
              href: "/mahasiswa/revisi-sempro",
              label: "Revisi Sempro",
              icon: ShieldCheck,
            },
            {
              href: "/mahasiswa/revisi-sidang",
              label: "Revisi Sidang",
              icon: ShieldCheck,
            },
            {
              href: "/mahasiswa/khs-nilai",
              label: "Nilai & KHS",
              icon: Award,
            },
          ],
        },
      ];
    }

    if (role === "DOSEN") {
      return [
        {
          title: "SEBAGAI PEMBIMBING",
          items: [
            {
              href: "/dosen/antrean-validasi",
              label: "Antrean Pembimbing",
              icon: CheckCircle2,
            },
          ],
        },
        {
          title: "SEBAGAI PENGUJI",
          items: [
            {
              href: "/dosen/hasil-ujian",
              label: "Jadwal & Hasil Ujian",
              icon: GitMerge,
            },
            {
              href: "/dosen/validasi-revisi",
              label: "Validasi Revisi",
              icon: ShieldCheck,
            },
            {
              href: "/dosen/penilaian-sidang",
              label: "Penilaian Sidang",
              icon: Award,
            },
          ],
        },
      ];
    }

    if (role === "KAPRODI") {
      return [
        {
          title: "PROGRAM STUDI",
          items: [
            {
              href: "/kaprodi/persetujuan",
              label: "Persetujuan & Jadwal",
              icon: UserCheck,
            },
            {
              href: "/kaprodi/dashboard-kpi",
              label: "Evaluasi Kinerja (KPI)",
              icon: BarChart3,
            },
          ],
        },
      ];
    }

    if (role === "KAJUR") {
      return [
        {
          title: "JURUSAN",
          items: [
            {
              href: "/kajur/pengesahan-khs",
              label: "Pengesahan KHS",
              icon: Award,
            },
          ],
        },
      ];
    }

    if (role === "ADMIN_PRODI") {
      return [
        {
          title: "ADMINISTRASI",
          items: [
            {
              href: "/admin/manajemen-jadwal",
              label: "Jadwal & Ruangan",
              icon: Calendar,
            },
            {
              href: "/admin/master-kalender-timer",
              label: "Master Kuota, Kalender & SLA",
              icon: Clock,
            },
          ],
        },
      ];
    }

    return [];
  };

  const navSections = getNavSections();

  // Active page title helper
  const getPageTitle = () => {
    for (const sec of navSections) {
      for (const item of sec.items) {
        if (pathname === item.href) return item.label;
      }
    }
    if (pathname === "/") return "Beranda SISRI To-Be";
    if (pathname === "/login") return "Portal Autentikasi";
    return "Sistem Informasi Skripsi";
  };

  // Grouped demo accounts for Demo Switcher modal/dropdown
  const quickAccounts = [
    {
      category: "Mahasiswa (Skenario SIAKAD & State Machine)",
      users: [
        { name: "Ahmad Dani", nim: "210411100001", label: "Mhs Reguler (128 SKS Layak)", role: "MAHASISWA" },
        { name: "Bagus Pratama", nim: "210411100002", label: "Mhs Kurang SKS (110 SKS - Ditolak)", role: "MAHASISWA" },
        { name: "Citra Amelia", nim: "210411100003", label: "Mhs MBKM Riset (Konversi)", role: "MAHASISWA" },
        { name: "Dimas Prayogo", nim: "210411100004", label: "Mhs Siap Sempro (4 Log ACC)", role: "MAHASISWA" },
        { name: "Eka Saputri", nim: "210411100005", label: "Mhs Siap Sidang (Jeda 2 Bln)", role: "MAHASISWA" },
        { name: "Farhan Maulana", nim: "210411100006", label: "Demo SLA Lewat (Merah)", role: "MAHASISWA" },
        { name: "Gilang Ramadhan", nim: "210411100007", label: "Demo Expired 2 Semester", role: "MAHASISWA" },
      ],
    },
    {
      category: "Dosen Pembimbing & Penguji (9 Dosen — 4 Bidang)",
      users: [
        { name: "Dr. Firman Arifin", nim: "197507102000031003", label: "Bidang TPL (Dospem / Penguji)", role: "DOSEN" },
        { name: "Gita Indah, M.Kom.", nim: "198308152008121004", label: "Bidang TPL (Dospem / Penguji)", role: "DOSEN" },
        { name: "Dr. Eko Prasetyo", nim: "198202022006021002", label: "Bidang KK (Dospem / Penguji)", role: "DOSEN" },
        { name: "Dr. Wahyudi Setiawan", nim: "198105102006041009", label: "Bidang KK (Dospem / Penguji)", role: "DOSEN" },
        { name: "Drs. Bambang Hariyanto", nim: "198001012005011001", label: "Bidang KK (Penguji • Kuota Penuh)", role: "DOSEN" },
        { name: "Indah Lestari, M.Eng.", nim: "198411252009122006", label: "Bidang NLP (Dospem / Penguji)", role: "DOSEN" },
        { name: "Dr. Arif Muntasa", nim: "197608122002121007", label: "Bidang NLP (Dospem / Penguji)", role: "DOSEN" },
        { name: "Hendra Susanto, M.Cs.", nim: "197904202005011005", label: "Bidang STJ (Dospem / Penguji)", role: "DOSEN" },
        { name: "Dian Rahmawati, M.Kom.", nim: "198603192012122008", label: "Bidang STJ (Dospem / Penguji)", role: "DOSEN" },
      ],
    },
    {
      category: "Pimpinan & Administrasi Prodi",
      users: [
        { name: "Dr. Rika Yunitarini", nim: "197805122003121001", label: "Koordinator Program Studi", role: "KAPRODI" },
        { name: "Prof. Achmad Jauhari", nim: "197103151998021001", label: "Ketua Jurusan Informatika", role: "KAJUR" },
        { name: "Budi Santoso", nim: "198501012010121002", label: "Admin Program Studi", role: "ADMIN_PRODI" },
      ],
    },
  ];

  // ==========================================
  // PUBLIC / UNLOGGED LAYOUT (e.g. /login or /)
  // ==========================================
  if (isPublicPage) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f8f5ff] text-[#0a0118]">
        {/* Clean Flat Public Header (1 Solid Color) */}
        <header className="sticky top-0 z-50 bg-white text-[#0a0118] border-b border-[#e8e1f5]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-[#5110f4] flex items-center justify-center text-white group-hover:bg-[#4209cf] transition-colors">
                <GraduationCap className="w-5.5 h-5.5 text-white" />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight text-[#0a0118] block leading-none">
                  SISRI <span className="text-[#5110f4]">To-Be</span>
                </span>
                <span className="text-[10px] text-[#52456b] block font-medium mt-0.5">
                  Universitas Trunojoyo Madura • Kelompok 8
                </span>
              </div>
            </Link>

            <div className="flex items-center gap-3">
              {/* Demo Switcher Button in Public Header */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowSwitcher(!showSwitcher)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f7de50] text-[#0a0118] text-xs font-bold hover:bg-[#f0d330] transition"
                  suppressHydrationWarning
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#0a0118]" />
                  <span className="hidden sm:inline">Quick-Login Demo Switcher</span>
                  <span className="sm:hidden">Demo Switcher</span>
                  <ChevronDown className="w-3 h-3 text-[#0a0118]" />
                </button>

                {showSwitcher && (
                  <div className="absolute right-0 mt-2 w-84 bg-white text-[#0a0118] rounded-2xl shadow-xl border border-[#e8e1f5] py-3 z-50 max-h-[32rem] overflow-y-auto">
                    <div className="px-4 pb-2 border-b border-[#e8e1f5] flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-[#5110f4]" />
                        <span className="text-xs font-bold text-[#0a0118]">1-Click Demo Switcher</span>
                      </div>
                      <span className="text-[10px] bg-[#fde4d9] text-[#0a0118] font-bold px-2 py-0.5 rounded-full">
                        Kelompok 8
                      </span>
                    </div>

                    <div className="p-2 space-y-3">
                      {quickAccounts.map((sec, i) => (
                        <div key={i}>
                          <div className="px-2 py-1 text-[10px] font-bold text-[#52456b] uppercase tracking-wider">
                            {sec.category}
                          </div>
                          <div className="space-y-1 mt-1">
                            {sec.users.map((u) => (
                              <button
                                type="button"
                                key={u.nim}
                                onClick={() => handleQuickLogin(u.nim)}
                                className="w-full text-left px-3 py-2 rounded-xl text-xs hover:bg-[#fde4d9]/60 transition flex items-center justify-between group"
                                suppressHydrationWarning
                              >
                                <div>
                                  <div className="font-semibold text-[#0a0118] group-hover:text-[#5110f4]">
                                    {u.name}
                                  </div>
                                  <div className="text-[11px] text-[#52456b]">
                                    {u.label}
                                  </div>
                                </div>
                                <span className="text-[10px] font-mono text-[#5110f4] bg-[#f1ecf9] px-2 py-0.5 rounded-md font-semibold">
                                  {u.role}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/login"
                className="px-4 py-2 rounded-xl bg-[#5110f4] text-white text-xs font-bold hover:bg-[#4209cf] transition"
              >
                Masuk Portal
              </Link>
            </div>
          </div>
        </header>

        {/* Public Content Container */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
      </div>
    );
  }

  // ==========================================
  // AUTHENTICATED DASHBOARD LAYOUT (FLAT CLEAN SIDEBAR + HEADER)
  // ==========================================
  return (
    <div className="min-h-screen bg-[#f8f5ff] text-[#0a0118] flex flex-col md:flex-row antialiased">
      {/* Mobile Sidebar Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-[#0a0118]/40 z-40 md:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* ======================================================== */}
      {/* 1. LEFT SIDEBAR (Flat Light Surface — 1 Warna Solid)     */}
      {/* ======================================================== */}
      <aside
        className={`fixed md:sticky top-0 z-50 h-screen transition-all duration-300 ease-in-out flex flex-col bg-[#f1ecf9] text-[#0a0118] border-r border-[#e4dcf5] ${
          isMobileOpen ? "translate-x-0 w-72" : "-translate-x-full md:translate-x-0"
        } ${isCollapsed ? "md:w-20" : "md:w-72"}`}
      >
        {/* Sidebar Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#e4dcf5] shrink-0">
          <Link href="/" className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-[#5110f4] flex items-center justify-center text-white shrink-0">
              <GraduationCap className="w-5.5 h-5.5 text-white" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="font-extrabold text-base tracking-tight text-[#0a0118] leading-none truncate">
                  SISRI <span className="text-[#5110f4]">To-Be</span>
                </div>
                <div className="text-[10px] text-[#52456b] font-medium mt-1 truncate">
                  Teknik Informatika UTM
                </div>
              </div>
            )}
          </Link>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            className="md:hidden p-1.5 text-[#52456b] hover:text-[#0a0118] rounded-lg hover:bg-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Mini Profile in Sidebar (Solid Card) */}
        {!isCollapsed && (
          <div className="p-3 mx-3 mt-3 rounded-2xl bg-white border border-[#e4dcf5] shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#f7de50] text-[#0a0118] font-extrabold flex items-center justify-center text-xs shrink-0">
                {(currentUser?.fullName || currentUser?.full_name || "U")
                  .charAt(0)
                  .toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs text-[#0a0118] truncate leading-tight">
                  {currentUser?.fullName || currentUser?.full_name}
                </div>
                <div className="text-[11px] font-mono text-[#52456b] truncate mt-0.5">
                  {currentUser?.identityNumber}
                </div>
              </div>
            </div>
            <div className="mt-2.5 pt-2 border-t border-[#f1ecf9] flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-[#fde4d9] text-[#0a0118]">
                {currentUser?.role}
              </span>
              <span className="text-[10px] font-medium text-[#52456b]">Kelompok 8</span>
            </div>
          </div>
        )}

        {/* Navigation Sections (Active Pill = Soft Secondary #fde4d9) */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navSections.map((sec, idx) => (
            <div key={idx} className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-extrabold tracking-wider text-[#52456b] uppercase">
                  {sec.title}
                </div>
              )}
              <div className="space-y-1">
                {sec.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={isCollapsed ? item.label : undefined}
                      className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs transition-colors ${
                        isActive
                          ? "bg-[#fde4d9] text-[#0a0118] font-bold"
                          : "text-[#4c4161] font-medium hover:text-[#0a0118] hover:bg-white"
                      } ${isCollapsed ? "justify-center px-2" : ""}`}
                    >
                      <Icon
                        className={`w-4.5 h-4.5 shrink-0 ${
                          isActive ? "text-[#5110f4]" : "text-[#d9a900]"
                        }`}
                      />
                      {!isCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                      {!isCollapsed && isActive && (
                        <ChevronRight className="w-3.5 h-3.5 ml-auto text-[#5110f4]" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-[#e4dcf5] shrink-0 flex items-center justify-between gap-2 pb-8">
          {!isCollapsed && (
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-white text-[#0a0118] hover:bg-[#fde4d9] transition border border-[#e4dcf5]"
              suppressHydrationWarning
            >
              <LogOut className="w-4 h-4 text-[#5110f4]" />
              <span>Keluar Sesi</span>
            </button>
          )}

          {/* Desktop collapse toggle */}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden md:flex p-2 rounded-xl bg-white text-[#52456b] hover:text-[#0a0118] hover:bg-[#fde4d9] transition items-center justify-center shrink-0 border border-[#e4dcf5]"
            title={isCollapsed ? "Perluas Sidebar" : "Perkecil Sidebar"}
          >
            <ChevronRight
              className={`w-4 h-4 transition-transform duration-200 ${
                isCollapsed ? "" : "rotate-180"
              }`}
            />
          </button>
        </div>
      </aside>

      {/* ======================================================== */}
      {/* 2. MAIN CONTENT AREA (Flat White Header + Halaman)       */}
      {/* ======================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Solid Top Header Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#e4dcf5] px-4 sm:px-6 flex items-center justify-between">
          {/* Header Left: Hamburger Toggle & Page Title */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              className="md:hidden p-2 text-[#0a0118] hover:bg-[#f1ecf9] rounded-xl"
              title="Buka Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              <div className="text-[10px] font-bold text-[#5110f4] tracking-wider uppercase flex items-center gap-1.5">
                <span>SISRI To-Be UTM</span>
                <span className="text-[#d6cbe9]">•</span>
                <span className="text-[#52456b]">{currentUser?.role}</span>
              </div>
              <h1 className="text-sm sm:text-base font-extrabold text-[#0a0118] leading-tight">
                {getPageTitle()}
              </h1>
            </div>
          </div>

          {/* Header Right: Academic Indicator & 1-Click Demo Switcher */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Academic Year Pill */}
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f1ecf9] text-[#0a0118] text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#5110f4]"></span>
              <span>Semester Gasal 2026/2027</span>
            </div>

            {/* Quick-Login Demo Switcher (Solid Accent #f7de50) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSwitcher(!showSwitcher)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f7de50] text-[#0a0118] text-xs font-bold hover:bg-[#f0d330] transition"
                suppressHydrationWarning
              >
                <Sparkles className="w-3.5 h-3.5 text-[#0a0118]" />
                <span className="hidden sm:inline">Demo Switcher</span>
                <span className="sm:hidden">Demo</span>
                <ChevronDown className="w-3 h-3 text-[#0a0118]" />
              </button>

              {/* Demo Switcher Dropdown Modal */}
              {showSwitcher && (
                <div className="absolute right-0 mt-2 w-88 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 py-3 z-50 max-h-[32rem] overflow-y-auto animate-in fade-in zoom-in-95">
                  <div className="px-4 pb-2.5 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span className="text-xs font-bold text-slate-800">
                        1-Click Demo Switcher
                      </span>
                    </div>
                    <span className="text-[10px] bg-[#5110f4]/10 text-[#5110f4] font-bold px-2 py-0.5 rounded-full">
                      Kelompok 8
                    </span>
                  </div>

                  {/* Search filter inside switcher */}
                  <div className="px-3 pt-2 pb-1">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        value={switcherSearch}
                        onChange={(e) => setSwitcherSearch(e.target.value)}
                        placeholder="Cari aktor demo..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-[#5110f4] text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="p-2 space-y-3">
                    {quickAccounts.map((sec, i) => {
                      const filteredUsers = sec.users.filter(
                        (u) =>
                          u.name.toLowerCase().includes(switcherSearch.toLowerCase()) ||
                          u.label.toLowerCase().includes(switcherSearch.toLowerCase()) ||
                          u.nim.includes(switcherSearch)
                      );

                      if (filteredUsers.length === 0) return null;

                      return (
                        <div key={i}>
                          <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            {sec.category}
                          </div>
                          <div className="space-y-1 mt-1">
                            {filteredUsers.map((u) => {
                              const isCurrent = currentUser?.identityNumber === u.nim;
                              return (
                                <button
                                  type="button"
                                  key={u.nim}
                                  onClick={() => handleQuickLogin(u.nim)}
                                  className={`w-full text-left px-3 py-2 rounded-xl text-xs transition border flex items-center justify-between group ${
                                    isCurrent
                                      ? "bg-[#f8f5ff]/90 border-blue-300 font-bold text-blue-900"
                                      : "border-transparent hover:border-[#5110f4]/25 hover:bg-slate-50 text-slate-800"
                                  }`}
                                  suppressHydrationWarning
                                >
                                  <div className="min-w-0 pr-2">
                                    <div className="font-semibold text-slate-900 group-hover:text-[#5110f4] flex items-center gap-1.5 truncate">
                                      {u.name}
                                      {isCurrent && (
                                        <span className="text-[9px] bg-[#5110f4] text-white px-1.5 py-0.2 rounded font-bold">
                                          Aktif
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate">
                                      {u.label}
                                    </div>
                                  </div>
                                  <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                                    {u.role}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar Sesi"
              className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition border border-transparent hover:border-rose-200"
              suppressHydrationWarning
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Dynamic Main Page Content — key berdasarkan user ID memastikan remount bersih saat switch akun! */}
        <main
          key={currentUser?.id || "guest"}
          className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto overflow-y-auto"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export default AppShell;

