/**
 * Pemetaan label tampilan Bahasa Indonesia untuk seluruh status State Machine,
 * keputusan ujian, dan status validasi (kode database tetap mengikuti schema.dbml).
 */

export const PROJECT_STATUS_LABELS: Record<string, string> = {
  BELUM_ADA_PROYEK: "Belum Memulai Skripsi",
  TOPIC_SUBMISSION: "Pengajuan Topik",
  GUIDANCE_PROPOSAL: "Bimbingan Proposal",
  SEMPRO_REGISTERED: "Terdaftar Seminar Proposal",
  SEMPRO_REVISION: "Revisi Seminar Proposal",
  RESEARCH_IN_PROGRESS: "Masa Penelitian",
  EXPIRED_CHANGE_TOPIC: "Kedaluwarsa (Wajib Ganti Topik)",
  DEFENSE_REGISTERED: "Terdaftar Sidang Skripsi",
  DEFENSE_REVISION: "Revisi Sidang Skripsi",
  COMPLETED_GRADED: "Lulus & KHS Terbit",
};

export const EVENT_RESULT_LABELS: Record<string, string> = {
  PENDING: "Menunggu Hasil Ujian",
  LULUS_TANPA_REVISI: "Lulus Tanpa Revisi",
  LULUS_BERSYARAT_REVISI: "Lulus Bersyarat Revisi",
  TIDAK_LULUS: "Tidak Lulus (Mengulang)",
};

export const APPROVAL_STATUS_LABELS: Record<string, string> = {
  PENDING: "Menunggu",
  APPROVED: "Disetujui",
  APPROVED_COMPLETE: "Disetujui Lengkap",
  REJECTED: "Ditolak",
  REJECTED_NEEDS_REWORK: "Perlu Perbaikan Ulang",
  RETURNED_FOR_REVISION: "Perlu Perbaikan",
  NEEDS_REVISION: "Perlu Revisi",
};

export function formatProjectStatus(status?: string | null): string {
  if (!status) return "Belum Memulai Skripsi";
  return PROJECT_STATUS_LABELS[status] || status.replace(/_/g, " ");
}

export function formatEventResult(result?: string | null): string {
  if (!result) return "Menunggu Hasil Ujian";
  return EVENT_RESULT_LABELS[result] || result.replace(/_/g, " ");
}

export function formatApprovalStatus(status?: string | null): string {
  if (!status) return "Menunggu";
  return APPROVAL_STATUS_LABELS[status] || status.replace(/_/g, " ");
}
