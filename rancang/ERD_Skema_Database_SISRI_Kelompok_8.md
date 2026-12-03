**TAHAP 3: DOKUMEN ARSITEKTUR DATABASE** 

# **ENTITY RELATIONSHIP DIAGRAM (ERD) & SKEMA DATABASE SISTEM INFORMASI SKRIPSI (SISRI) TO-BE** 

Program Studi Teknik Informatika — Universitas Trunodjoyo Madura (Kelompok 8) 

Dokumen ini memuat rancangan tabel, relasi (ERD), dan tipe data untuk 14 tabel utama yang dirancang khusus guna mengakomodasi alur BPMN To-Be, mengatasi Pain Point (P1-P8), serta mendukung mesin perekaman waktu (timestamp) untuk Kontrak KPI (K1-K10). 

## **1. Arsitektur 14 Tabel (Terbagi dalam 5 Modul)** 

|**Nama Modul**|**Daftar Tabel**|**Fungsi Utama & Integrasi Proses**<br>**Bisnis**|
|---|---|---|
|**Modul Pengguna &**<br>**Integrasi SIAKAD**|1. users<br>2. research_fields<br>3. siakad_student_records|Menyimpan data aktor (RBAC), master<br>bidang keahlian, dan sinkronisasi syarat<br>akademik 120 SKS serta KHS SIAKAD.|
|**Modul Inisiasi,**|4. thesis_projects|Manajemen status skripsi, siklus|
|**Topik & Bimbingan**|5. topic_submissions<br>6. guidance_logs|pengajuan topik (P1), validasi format<br>otomatis, dan log bimbingan (P2).|
|**Modul Seminar,**<br>**Sidang & Jadwal**|7. rooms<br>8. academic_events<br>9. event_examiners|Mengakomodasi Parallel Gateway<br>Pendaftaran Sempro (P3) & Sidang (P6),<br>penjadwalan otomatis, dan alokasi<br>dewan penguji.|
|**Modul Siklus Revisi**<br>**& Penilaian Akhir**|10. revision_cycles<br>11. revision_approvals<br>12. assessment_scores|Mencatat siklus revisi (cycle_number)<br>untuk Sempro & Sidang (P4, P7) serta<br>kalkulasi nilai sidang otomatis (P8).|
|**Modul Kontrol SLA**<br>**& Mesin KPI**|13. sla_reminders<br>14. working_calendar|Log eksekusi Boundary Timer otomatis<br>dan master kalender hari kerja untuk<br>perhitungan KPI K1-K9 yang presisi.|



## **2. Kamus Data & Penjelasan Kolom Kritis** 

### **A. Tabel thesis_projects (Data Induk Skripsi)** 

Menyimpan status skripsi secara keseluruhan dan berfungsi sebagai kontrol durasi 2 semester (P5). 

|**Nama Kolom**|**Tipe Data**|**Aturan Bisnis & Relasi**|
|---|---|---|
|**id**|UUID (PK)|Primary Key|
|**student_id**|UUID (FK)|Relasi ke tabel users.|
|**entry_path**|ENUM|REGULER atau MBKM_RISET (Dua Start<br>Event).|
|**project_status**|ENUM|State Machine: TOPIC_SUBMISSION s.d.<br>COMPLETED_GRADED.|



|**Nama Kolom**|**Tipe Data**|**Aturan Bisnis & Relasi**|
|---|---|---|
|**first_topic_submitted_at**|TIMESTAMP|Titik awal pengukuran KPI K10 (Total<br>Waktu Skripsi).|
|**max_research_deadline_at**|TIMESTAMP|Batas maksimal 2 semester. Memicu<br>Boundary Timer P5 jika terlewati.|



### **B. Tabel topic_submissions (Siklus Pengajuan Topik)** 

|**Nama Kolom**|**Tipe Data**|**Aturan Bisnis & Relasi**|
|---|---|---|
|**submission_cycle_number**|INT|Nilai 1 digunakan untuk KPI K3.<br>Bertambah jika pengajuan ditolak.|
|**is_auto_format_valid**|BOOLEAN|Service Task validasi format otomatis<br>(Mengatasi P1).|
|**submitted_at**|TIMESTAMP|Titik awal KPI K1 dan pemicu SLA Timer.|
|**sla_deadline_at**|TIMESTAMP|Batas waktu 3 Hari Kerja untuk validasi<br>dosen.|
|**decided_at**|TIMESTAMP|Titik akhir KPI K1 (Saat Kaprodi &<br>Dospem selesai validasi).|



### **C. Tabel academic_events (Seminar & Sidang)** 

|**Nama Kolom**|**Tipe Data**|**Aturan Bisnis & Relasi**|
|---|---|---|
|**event_type**|ENUM|SEMPRO atau SIDANG.|
|**verify_krs_and_prereq_status**|BOOLEAN|Hasil cabang pertama dari Parallel Split<br>(+) pengecekan SIAKAD.|
|**sup1_approval_status**|ENUM|Persetujuan dari cabang kedua Parallel<br>Split (+).|
|**ready_to_schedule_at**|TIMESTAMP|Titik awal K4 dan K7. Terekam saat<br>Parallel Join (+) terpenuhi.|
|**actual_executed_at**|TIMESTAMP|Titik akhir K4 dan K7. Terekam setelah<br>hari-H ujian.|



### **D. Tabel revision_cycles (Siklus Revisi)** 

Mencatat setiap kali mahasiswa mengunggah paket revisi. Menggantikan proses revisi berulang-ulang tanpa jejak yang ada di As-Is (P4, P7). 

|**Nama Kolom**|**Tipe Data**|**Aturan Bisnis & Relasi**|
|---|---|---|
|**revision_stage**|ENUM|SEMPRO (Untuk K5, K6) atau SIDANG<br>(Untuk K8).|
|**cycle_number**|INT|Jumlah pengulangan (KPI K6). Nilai 1|



|**Nama Kolom**|**Tipe Data**|**Aturan Bisnis & Relasi**|
|---|---|---|
|||dipakai untuk mengukur KPI K5 & K8.|
|**sla_deadline_at**|TIMESTAMP|Batas waktu 3 Hari Kerja untuk penguji<br>memeriksa revisi.|



## **3. Kode DBML (Database Markup Language)** 

Kode ini dapat di-copy-paste langsung ke dbdiagram.io untuk visualisasi interaktif atau diberikan ke AI Agent (Cursor/Windsurf) untuk men-generate migrasi SQL otomatis. 

```
// ==========================================
// DBML SCHEMA: SISRI TO-BE (Kelompok 8)
// ==========================================
Table users {
  id uuid [pk]
  identity_number varchar(30) [unique]
  full_name varchar(150)
  role varchar(20)
}
Table siakad_student_records {
  id uuid [pk]
  student_id uuid [ref: - users.id]
  total_sks_completed int
  khs_published_at timestamp
}
Table thesis_projects {
  id uuid [pk]
  student_id uuid [ref: > users.id]
  project_status varchar(30)
  first_topic_submitted_at timestamp
}
Table topic_submissions {
  id uuid [pk]
  thesis_project_id uuid [ref: > thesis_projects.id]
  submission_cycle_number int
  submitted_at timestamp
  sla_deadline_at timestamp
  decided_at timestamp
}
Table academic_events {
  id uuid [pk]
  thesis_project_id uuid [ref: > thesis_projects.id]
  event_type varchar(20)
  ready_to_schedule_at timestamp
  actual_executed_at timestamp
}
Table revision_cycles {
  id uuid [pk]
  academic_event_id uuid [ref: > academic_events.id]
  revision_stage varchar(20)
  cycle_number int
  sla_deadline_at timestamp
}
// (Struktur lengkap 14 tabel telah disesuaikan di instruksi sebelumnya)
```

