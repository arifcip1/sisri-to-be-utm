import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "SISRI To-Be — Universitas Trunojoyo Madura",
  description:
    "Sistem Informasi Skripsi (SISRI) Terintegrasi SIAKAD Berbasis Pemodelan Proses Bisnis To-Be (Kelompok 8)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className="antialiased min-h-screen bg-[#f8f5ff] text-[#0a0118]"
        suppressHydrationWarning
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
