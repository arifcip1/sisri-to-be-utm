"use client";

import React from "react";
import { Clock, AlertTriangle, CheckCircle, AlertCircle } from "lucide-react";

interface SlaTimerBadgeProps {
  submittedAt: string | Date;
  slaDeadlineAt: string | Date;
  status: "PENDING" | "APPROVED" | "REJECTED" | "NEEDS_REVISION" | string;
  className?: string;
}

/**
 * Menghitung jumlah hari kerja (Senin–Jumat) antara tanggal awal dan akhir secara presisi.
 */
function countWorkingDaysBetween(start: Date, end: Date): number {
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  if (e <= s) return 0;

  let workingDays = 0;
  const cursor = new Date(s);
  while (cursor < e) {
    cursor.setDate(cursor.getDate() + 1);
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) {
      workingDays++;
    }
  }
  return workingDays;
}

export function SlaTimerBadge({
  slaDeadlineAt,
  status,
  className = "",
}: SlaTimerBadgeProps) {
  const now = new Date();
  const deadline = new Date(slaDeadlineAt);
  const isPending = status === "PENDING";

  if (!isPending) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 ${className}`}
      >
        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
        Selesai divalidasi
      </span>
    );
  }

  const deadlineFormatted = deadline.toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  const isOverdue = now > deadline;

  if (isOverdue) {
    const overdueWorkingDays = countWorkingDaysBetween(deadline, now);
    const overdueHours = Math.max(1, Math.floor((now.getTime() - deadline.getTime()) / (1000 * 60 * 60)));
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-300 ${className}`}
      >
        <AlertCircle className="w-3.5 h-3.5 text-red-600" />
        Melewati SLA (
        {overdueWorkingDays > 0 ? `+${overdueWorkingDays} Hari Kerja` : `+${overdueHours} Jam`})
      </span>
    );
  }

  const remainingWorkingDays = countWorkingDaysBetween(now, deadline);
  const remainingTotalHours = Math.max(0, Math.floor((deadline.getTime() - now.getTime()) / (1000 * 60 * 60)));

  if (remainingWorkingDays === 0 || remainingTotalHours <= 24) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#f7de50] text-[#0a0118] ${className}`}
      >
        <AlertTriangle className="w-3.5 h-3.5 text-[#0a0118]" />
        Sisa {remainingTotalHours} Jam (s.d. {deadlineFormatted})
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#f1ecf9] text-[#5110f4] border border-[#5110f4]/20 ${className}`}
    >
      <Clock className="w-3.5 h-3.5 text-[#5110f4]" />
      Sisa {remainingWorkingDays} Hari Kerja (s.d. {deadlineFormatted})
    </span>
  );
}

export default SlaTimerBadge;
