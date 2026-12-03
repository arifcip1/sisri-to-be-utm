TAHAP 2: SPESIFIKASI PEMODELAN VISUAL & ALUR SISTEM (UML)
SISTEM INFORMASI SKRIPSI (SISRI) TO-BE
Program Studi Teknik Informatika — Universitas Trunodjoyo Madura (Kelompok 8)

Dokumen ini menjembatani Product Requirements Document (PRD) dengan implementasi kode aktual. Dokumen ini berisi Skenario Use Case terperinci, Activity Diagram spesifik per modul BPI, serta State Machine dan Sequence Diagram untuk otomatisasi proses (P1-P8).

================================================================================
BAB 1. SPESIFIKASI SKENARIO USE CASE (USE CASE SPECIFICATIONS)
Berikut adalah rincian langkah interaksi (Aktor vs Sistem) untuk 5 modul paling kritis di SISRI To-Be.

1.1 UC-01 & UC-02: Inisiasi & Pengajuan Topik (Solusi P1 | KPI K1, K3)
- Aktor Utama: Mahasiswa (Reguler / MBKM)
- Pre-condition: Mahasiswa berhasil login.
- Normal Flow (Skenario Sukses):
  1. Mahasiswa memilih menu "Mulai Skripsi".
  2. Sistem (SISRI) menembak API SIAKAD untuk mengecek SKS >= 120, status lulus MK Wajib, dan Dosen Wali (Service Task).
  3. Mahasiswa memilih bidang minat dan sistem menampilkan direktori Dosen Pembimbing 2 beserta sisa kuotanya.
  4. Mahasiswa mengisi judul, memilih Dospem 2, dan mengunggah PDF Draft Proposal.
  5. Sistem memvalidasi ukuran dan format PDF (Maks 15MB).
  6. Sistem menyimpan data, menset `first_topic_submitted_at` (K10) & `submitted_at` (K1), serta mengaktifkan TIMER-01 (SLA 3 Hari Kerja).
- Exception Flow (Skenario Gagal):
  - 2a. Jika SKS < 120 di SIAKAD: Sistem memblokir akses dan menampilkan error `SKS_OR_MK_NOT_ELIGIBLE`.
  - 3a. Jika kuota Dospem 2 penuh: Sistem mendisable tombol pilih dan menyarankan dosen lain.
- Post-condition: Status skripsi menjadi `TOPIC_SUBMISSION`.

1.2 UC-D1 & UC-P1: Validasi Pengajuan Topik Berjenjang (Solusi P1 | KPI K1)
- Aktor Utama: Dosen Pembimbing 1, Dosen Pembimbing 2, Kaprodi
- Pre-condition: Ada pengajuan berstatus `TOPIC_SUBMISSION` yang masuk.
- Normal Flow:
  1. Dospem 1 & 2 membuka dashboard validasi topik.
  2. Dospem 1 & 2 menekan tombol "APPROVED".
  3. Sistem meneruskan notifikasi ke Kaprodi.
  4. Kaprodi menekan tombol "APPROVED".
  5. Sistem mengubah status skripsi menjadi `GUIDANCE_PROPOSAL`, merekam `decided_at` (K1), dan mematikan TIMER-01.
- Exception Flow:
  - 2a. Dosen / Kaprodi menekan "REJECTED": Sistem langsung mengubah status menjadi `REJECTED`, merekam `decided_at`, dan mewajibkan mahasiswa membuat pengajuan ulang (Siklus bertambah).
  - Timer: Jika lewat 3 hari kerja dan belum divalidasi, sistem menjalankan `UC-S2` (Kirim Reminder SLA) tanpa mengubah status.

1.3 UC-M3 & UC-D2: Input & Validasi Log Bimbingan (Solusi P2 | KPI K2)
- Aktor Utama: Mahasiswa, Dosen Pembimbing
- Normal Flow:
  1. Mahasiswa menginput tanggal, materi, dan unggah draf bimbingan.
  2. Sistem merekam `submitted_at` (K2) dan menyalakan TIMER-02 (2 Hari Kerja).
  3. Dosen membuka dashboard bimbingan dan menekan "APPROVED".
  4. Sistem merekam `first_decision_at` (K2) secara permanen (write-once).
  5. Sistem mengecek total log APPROVED. Jika >= 4, sistem membuka kunci pendaftaran Seminar Proposal.
- Exception Flow:
  - 3a. Dosen menekan "NEEDS REVISION": Sistem tetap merekam `first_decision_at` (K2) karena dosen sudah merespons, namun log ini tidak dihitung dalam syarat Sempro.

1.4 UC-M6, UC-P3 & UC-S4: Daftar Sidang (Parallel Gateway) & Auto-Schedule (Solusi P6 | KPI K7)
- Aktor Utama: Mahasiswa, Sistem (SISRI), Dosen Pembimbing, Kaprodi
- Normal Flow:
  1. Mahasiswa klik "Daftar Sidang Skripsi" dan unggah Naskah Final.
  2. Sistem menjalankan PARALLEL SPLIT (+):
     - Cabang 1: Sistem mengecek KRS Skripsi di SIAKAD dan memastikan jeda pasca-Sempro >= 2 bulan. Jika ya, set flag `Verify_KRS = True`.
     - Cabang 2: Sistem mengirim notifikasi persetujuan ke Dospem.
  3. Dospem menekan "APPROVED", sistem meneruskan ke Kaprodi.
  4. Kaprodi menekan "APPROVED".
  5. Sistem mengeksekusi PARALLEL JOIN (+). Karena Cabang 1 dan Cabang 2 bernilai True, sistem merekam `ready_to_schedule_at` (K7).
  6. Sistem menjalankan Algoritma Penjadwalan: Mencari `rooms` kosong dan `event_examiners` yang tidak bentrok.
  7. Sistem menerbitkan jadwal dan mempublikasikan notifikasi.
- Exception Flow:
  - 2a. Cabang 1 Gagal (KRS belum diambil): Sistem mengirim notifikasi error `KRS_THESIS_NOT_TAKEN` kepada mahasiswa. Jadwal tidak akan dialokasikan meskipun Kaprodi setuju.

1.5 UC-S5: Pemantauan Durasi 2 Semester (Solusi P5)
- Aktor Utama: SISRI Automation Engine (Background Worker)
- Normal Flow:
  1. Scheduler berjalan tiap jam mengecek tabel `thesis_projects`.
  2. Sistem menemukan skripsi dengan status `RESEARCH_IN_PROGRESS` yang mendekati `max_research_deadline_at`.
  3. H-60, H-30, H-14: Sistem mengirim notifikasi peringatan (Warning).
  4. Hari H (Deadline Terlewati): Sistem secara paksa mengubah status menjadi `EXPIRED_CHANGE_TOPIC`.
  5. Sistem membatalkan topik tersebut dan mengirim notifikasi pembatalan ke Mahasiswa dan Dospem.

================================================================================
BAB 2. ACTIVITY DIAGRAM PER MODUL (MERMAID CODE)

Berikut adalah kode Mermaid spesifik untuk Modul Parallel Gateway & Penjadwalan Otomatis (Sempro & Sidang) yang siap di-generate di Draw.io.

```mermaid
flowchart TD
    Start((Mulai Daftar Sidang)) --> Upload[Mhs Unggah Naskah Final]
    Upload --> Split{{+ Parallel Split}}
    
    %% Cabang Sistem
    Split --> CekKRS[Sistem: Cek KRS SIAKAD]
    CekKRS --> ValidKRS{Valid?}
    ValidKRS -- Ya --> FlagKRS[Set CabangSistem = True]
    ValidKRS -- Tidak --> ErrKRS[Tolak Pendaftaran: KRS_THESIS_NOT_TAKEN]
    
    %% Cabang Aktor
    Split --> NotifDospem[Sistem: Notif Dospem]
    NotifDospem --> AppDospem{Dospem Setuju?}
    AppDospem -- Ya --> NotifKaprodi[Sistem: Notif Kaprodi]
    NotifKaprodi --> AppKaprodi{Kaprodi Setuju?}
    AppKaprodi -- Ya --> FlagAktor[Set CabangAktor = True]
    
    FlagKRS --> Join{{+ Parallel Join}}
    FlagAktor --> Join
    
    Join --> SetWaktu[Sistem: Set ready_to_schedule_at]
    SetWaktu --> AutoSchedule[Sistem: Cari Ruang & Penguji Kosong (ACID Transaction)]
    AutoSchedule --> End((Selesai: Jadwal Terbit))
```

================================================================================
BAB 3. STATE MACHINE & KODE STATUS
(Sesuai dengan rancangan pada Tabel State Machine di Dokumen PRD Bab 3).
Status skripsi dikendalikan ketat melalui urutan berikut:
[INIT] -> TOPIC_SUBMISSION -> GUIDANCE_PROPOSAL -> SEMPRO_REGISTERED -> 
SEMPRO_REVISION -> RESEARCH_IN_PROGRESS -> DEFENSE_REGISTERED -> 
DEFENSE_REVISION -> COMPLETED_GRADED (KHS Terbit).
Pengecualian: Dari RESEARCH_IN_PROGRESS dapat melompat ke EXPIRED_CHANGE_TOPIC jika Boundary Timer 2 Semester terpenuhi.