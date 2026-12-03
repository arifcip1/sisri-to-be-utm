"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const userStr = localStorage.getItem("sisri_user");
    if (!userStr) {
      router.push("/login");
      return;
    }
    try {
      const user = JSON.parse(userStr);
      if (user.role === "MAHASISWA") router.push("/mahasiswa/dashboard");
      else if (user.role === "DOSEN") router.push("/dosen/antrean-validasi");
      else if (user.role === "KAPRODI") router.push("/kaprodi/persetujuan");
      else if (user.role === "KAJUR") router.push("/kajur/pengesahan-khs");
      else router.push("/admin/manajemen-jadwal");
    } catch {
      router.push("/login");
    }
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="text-center text-muted-foreground text-sm">
        Memuat portal SISRI To-Be...
      </div>
    </div>
  );
}

