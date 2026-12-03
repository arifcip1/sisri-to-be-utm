**TAHAP 3 (FINAL): PANDUAN DATABASE, SEEDER & ERD (LENGKAP 14 TABEL)** 

# **ARAHAN ARSITEKTUR DATABASE, SPESIFIKASI DATA DUMMY (SEEDER) & SKEMA ERD DBML SISTEM INFORMASI SKRIPSI (SISRI) TO-BE** 

Program Studi Teknik Informatika — Universitas Trunodjoyo Madura (Kelompok 8) 

|**Bagian Dokumen**|**Cakupan & Instruksi untuk Fullstack Developer / AI Agent**|
|---|---|
|**1. Arahan Pembangunan Skema Database**|5 aturan teknis implementasi migrasi database (UUID, Enum State<br>Machine, Write-Once Timestamp KPI, Indexing SLA Timer, &<br>Fungsi Hari Kerja).|
|**2. Arahan Pembuatan Data Dummy (Seeder)**|6 skenario data awal (Master Data, RBAC Users, SIAKAD Records,<br>Paralel Sempro/Sidang, Simulasi SLA Expired, & Histori KPI K1-<br>K10).|
|**3. Ringkasan 14 Tabel & Kamus Data Kritis**|Pemetaan fungsi 14 tabel terintegrasi beserta kolom pencatat<br>waktu untuk evaluasi Kontrak KPI (K1–K10) dan Pain Point (P1–<br>P8).|
|**4. Kode Final ERD (schema.dbml Lengkap)**|Kode DBML utuh 14 tabel yang siap divisualisasikan di<br>dbdiagram.io atau dijadikan konteks AI Coding Agent untuk<br>generate SQL/Prisma/Laravel.|



## **1. Arahan Pembangunan Skema Database (Untuk Developer & AI Agent)** 

Fullstack Developer cukup menyalin kode DBML 14 Tabel pada Bab 4 ke dalam repositori proyek sebagai file schema.dbml, kemudian mengarahkan AI Coding Agent (Cursor / Windsurf / GitHub Copilot) untuk men-generate migration (Prisma / Laravel Migration / TypeORM / PostgreSQL) dengan mematuhi 5 aturan teknis berikut: 

- **1. Tipe Data & Constraint Ketat:** Gunakan UUID sebagai Primary Key (id) di seluruh tabel (kecuali working_calendar yang menggunakan DATE sebagai PK). Gunakan tipe ENUM (atau VARCHAR dengan check constraint) untuk seluruh kolom status (role, entry_path, project_status, approval_status, event_type, event_result) agar tidak ada status liar di luar State Machine. 

- **2. Aturan Kolom Timestamp KPI (Immutable / Write-Once):** Seluruh kolom timestamp yang menjadi titik ukur KPI (first_topic_submitted_at, submitted_at, decided_at, first_decision_at, ready_to_schedule_at, actual_executed_at, grade_established_at, khs_published_at) wajib disimpan dalam zona waktu Asia/Jakarta (TIMESTAMPTZ). Buat guard di level Model/Service agar kolom first_decision_at (pada guidance_logs untuk KPI K2) dan first_topic_submitted_at (pada thesis_projects untuk KPI K10) hanya diisi satu kali saat masih NULL dan dilarang tertimpa (overwrite) ketika ada revisi atau ganti topik. 

- **3. Indexing untuk Performa Background Worker (SLA Timer):** Pasang Database Index pada kolom (validation_status, sla_deadline_at), (final_decision_status, sla_deadline_at), dan (project_status, max_research_deadline_at) agar Cron Job yang mengecek keterlambatan SLA setiap jam berjalan ringan tanpa membebani database. 

- **4. Transaksi Database (ACID) pada Parallel Join & Penjadwalan:** Saat persetujuan terakhir Sempro/Sidang diterima dan memicu Parallel Join (+), proses update ready_to_schedule_at serta pencarian slot ruangan (rooms) dan penguji (event_examiners) wajib dibungkus dalam satu transaksi database untuk mencegah double-booking. 

- **5. Fungsi Kalkulasi Hari Kerja (calc_working_days):** Tanamkan fungsi/utilitas perhitungan selisih Hari Kerja yang memfilter hari Sabtu, Minggu, serta tanggal dengan is_working_day = false pada tabel working_calendar (digunakan khusus untuk KPI K1, K2, K4, K7, dan K9, sedangkan K10 menggunakan selisih hari kalender penuh). 

## **2. Arahan Spesifikasi Data Dummy / Database Seeder** 

Instruksikan Fullstack Developer (atau AI Agent-nya) untuk membuat satu skrip Seeder otomatis (npm run seed / php artisan db:seed) yang mengisi 6 skenario data uji berikut agar seluruh fitur To-Be dan Dashboard KPI dapat langsung diuji dan didemokan tanpa input manual dari nol: 

|**Skenario Seeder**|**Tabel Target**|**Rincian Data Dummy yang Wajib Dibuat &**<br>**Tujuan Pengujian**|
|---|---|---|
|**Skenario 1:**<br>**Master Bidang, Ruang & Kalender**|research_fields,<br>rooms,<br>working_calendar|• 4 Bidang Minat: RPL, IOT, KBJ, dan ML.<br>• 3 Ruangan Aktif: R-SIDANG-1, R-<br>SIDANG-2, dan LAB-RPL.<br>• Kalender Kerja: Generate tanggal 1 tahun<br>penuh (Senin–Jumat = true, Sabtu–Minggu<br>& Libur Nasional = false).|
|**Skenario 2:**<br>**Akun Pengguna Semua Role & Kuota**|users|• 1 Akun Kaprodi, 1 Akun Kajur, dan 1 Akun<br>Admin Prodi.<br>• 6 Akun Dosen lintas bidang: wajib ada<br>minimal 1 Dosen bidang IoT dengan kuota<br>penuh (supervision_quota = 0) dan 1 Dosen<br>IoT dengan kuota tersedia<br>(supervision_quota = 5) untuk menguji fitur<br>rekomendasi kuota pada P1.|
|**Skenario 3:**<br>**Variasi Prasyarat SIAKAD Mahasiswa**|siakad_student_records|• Mahasiswa A (Layak Reguler):<br>total_sks_completed = 128,<br>mandatory_courses_passed = true,<br>is_thesis_krs_taken = true, memiliki Dosen<br>Wali otomatis.<br>• Mahasiswa B (Tidak Layak SKS):<br>total_sks_completed = 110 (< 120 SKS)<br>untuk mendemokan penolakan otomatis<br>Start Event.<br>• Mahasiswa C (Jalur MBKM Riset):<br>is_mbkm_research_completed = true<br>beserta judul dan file laporan MBKM untuk<br>mendemokan konversi jalur kedua.|
|**Skenario 4:**<br>**Mahasiswa Siap Sempro & Sidang Paralel**|thesis_projects,<br>guidance_logs,<br>academic_events|• Mahasiswa D (Siap Daftar Sempro):<br>Status GUIDANCE_PROPOSAL dengan 4<br>baris guidance_logs berstatus APPROVED<br>agar tombol Daftar Sempro langsung<br>terbuka.<br>• Mahasiswa E (Siap Daftar Sidang): Status<br>RESEARCH_IN_PROGRESS, sudah melewati<br>jeda 2 bulan pasca-Sempro<br>(min_defense_eligible_date <= hari ini),<br>hasil riset sudah divalidasi Dospem 1 & 2,<br>dan KRS Skripsi aktif (is_thesis_krs_taken =<br>true).|
|**Skenario 5:**<br>**Simulasi Lewat SLA & Lewat 2 Semester**|topic_submissions,<br>guidance_logs,<br>thesis_projects|• Buat 1 pengajuan topik dan 1 log<br>bimbingan berstatus PENDING dengan<br>sla_deadline_at = kemarin (NOW() - 1 day).<br>• Buat 1 mahasiswa berstatus<br>RESEARCH_IN_PROGRESS dengan<br>max_research_deadline_at sudah lewat 2<br>semester.<br>• Tujuan: Saat endpoint simulasi timer<br>dipanggil saat demo, sistem langsung<br>mengirim reminder otomatis dan memaksa<br>ganti topik (EXPIRED_CHANGE_TOPIC).|



|**Skenario Seeder**|**Tabel Target**|**Rincian Data Dummy yang Wajib Dibuat &**<br>**Tujuan Pengujian**|
|---|---|---|
|**Skenario 6:**<br>**Data Histori Lulus untuk Dashboard KPI**|Seluruh Tabel<br>(Status: COMPLETED_GRADED)|• Buat 5–10 data mahasiswa yang sudah<br>mencapai COMPLETED_GRADED (nilai<br>sudah terbit di KHS SIAKAD) dengan variasi:<br>topik pertama langsung disetujui (cycle = 1<br>untuk K3) vs ditolak dulu (cycle = 2), serta<br>variasi siklus revisi Sempro/Sidang (cycle =<br>1 vs 2 untuk K5, K6, K8).<br>• Tujuan: Agar grafik dan angka pada<br>Dashboard KPI K1–K10 langsung terisi<br>angka realistis saat pertama kali dibuka.|



## **3. Pemetaan 14 Tabel Database terhadap Alur BPMN To-Be & KPI** 

|**No & Nama Tabel**|**Modul**|**Kolom Kunci & Timestamp KPI**|**Fungsi pada BPMN To-Be**|
|---|---|---|---|
|**1. research_fields**|Pengguna & SIAKAD|id, code, name|Master bidang keahlian dosen<br>& topik skripsi (mengatasi isu<br>dosen bidang IoT/spesifik).|
|**2. users**|Pengguna & SIAKAD|role, research_field_id,<br>supervision_quota|Menyimpan seluruh aktor<br>sistem (Mahasiswa, Dosen,<br>Kaprodi, Kajur, Admin) & kuota<br>bimbingan.|
|**3. siakad_student_records**|Pengguna & SIAKAD|total_sks_completed,<br>academic_advisor_id,<br>is_thesis_krs_taken,<br>grade_established_at (Awal<br>K9), khs_published_at (Akhir K9<br>& K10)|Integrasi SIAKAD: syarat >= 120<br>SKS, Dosen Wali otomatis jadi<br>Dospem 1, cek KRS Sidang, &<br>publikasi nilai KHS.|
|**4. thesis_projects**|Inisiasi & Bimbingan|entry_path, project_status,<br>first_topic_submitted_at (Awal<br>K10),<br>min_defense_eligible_date,<br>max_research_deadline_at|Data induk siklus hidup skripsi,<br>kontrol jeda minimal 2 bulan<br>pasca-Sempro, & batas<br>maksimal 2 semester (P5).|
|**5. topic_submissions**|Inisiasi & Bimbingan|submission_cycle_number (K3),<br>is_auto_format_valid,<br>submitted_at (Awal K1),<br>sla_deadline_at, decided_at<br>(Akhir K1)|Siklus pengajuan topik, validasi<br>format standar otomatis, & SLA<br>Timer 3 hari kerja (P1).|
|**6. guidance_logs**|Inisiasi & Bimbingan|session_number,<br>validation_status, submitted_at<br>(Awal K2), sla_deadline_at,<br>first_decision_at (Akhir K2)|Pencatatan log bimbingan<br>terpusat, syarat minimal 4 log<br>disetujui, & SLA Timer 2 hari<br>kerja (P2).|
|**7. rooms**|Seminar & Sidang|room_code, capacity, is_active|Master ruangan untuk alokasi<br>penjadwalan otomatis Sempro<br>dan Sidang.|
|**8. academic_events**|Seminar & Sidang|event_type,<br>verify_krs_and_prereq_status,<br>ready_to_schedule_at (Awal<br>K4/K7), actual_executed_at<br>(Akhir K4/K7), event_result|Menangani Parallel Gateway<br>(+), penjadwalan otomatis, &<br>hasil keputusan Sempro (P3)<br>dan Sidang (P6).|
|**9. event_examiners**|Seminar & Sidang|examiner_role,<br>attendance_status,|Alokasi dewan penguji otomatis<br>& fitur penggantian penguji|



|**No & Nama Tabel**|**Modul**|**Kolom Kunci & Timestamp KPI**|**Fungsi pada BPMN To-Be**|
|---|---|---|---|
|||replaced_by_lecturer_id|darurat yang berhalangan pada<br>hari-H.|
|**10. revision_cycles**|Revisi & Penilaian|revision_stage, cycle_number<br>(K5, K6, K8), sla_deadline_at,<br>cycle_decision_status|Siklus pengumpulan paket<br>revisi satu pintu pada Sempro<br>(P4) dan Sidang (P7) beserta<br>SLA Timer 3 hari kerja.|
|**11. revision_approvals**|Revisi & Penilaian|rubric_criteria_checklist,<br>approval_status, validated_at|Validasi revisi per dosen<br>penguji berbasis checklist<br>rubrik terstandar.|
|**12. assessment_scores**|Revisi & Penilaian|presentation_score,<br>mastery_score,<br>methodology_and_result_score<br>, writing_standard_score,<br>weighted_total_score|Input nilai komponen<br>pembimbing & penguji serta<br>kalkulasi nilai akhir otomatis<br>(P8).|
|**13. sla_reminders**|Kontrol SLA & KPI|target_user_id, source_type,<br>triggered_at, is_resolved|Catatan bukti pengiriman<br>notifikasi pengingat otomatis<br>dari seluruh Boundary Timer.|
|**14. working_calendar**|Kontrol SLA & KPI|calendar_date (PK),<br>is_working_day,<br>holiday_description|Kalender hari kerja resmi untuk<br>memisahkan perhitungan Hari<br>Kerja (K1, K2, K4, K7, K9) vs Hari<br>Kalender (K10).|



## **4. Kode Final ERD Lengkap 14 Tabel (schema.dbml)** 

Salin seluruh blok kode di bawah ini ke dbdiagram.io/d untuk menghasilkan diagram ERD visual interaktif, atau simpan sebagai file schema.dbml untuk diberikan kepada AI Coding Agent: 

```
// =========================================================================
// FINAL DBML SCHEMA: SISTEM INFORMASI SKRIPSI (SISRI) TO-BE (14 TABEL)
// Mencakup Alur BPMN To-Be, Pain Points (P1-P8), & Kontrak KPI (K1-K10)
// =========================================================================
Enum user_role {
  MAHASISWA
  DOSEN
  KAPRODI
  KAJUR
  ADMIN_PRODI
}
Enum entry_path_type {
  REGULER
  MBKM_RISET
}
Enum project_status_type {
  TOPIC_SUBMISSION
  GUIDANCE_PROPOSAL
  SEMPRO_REGISTERED
  SEMPRO_REVISION
  RESEARCH_IN_PROGRESS
  DEFENSE_REGISTERED
  DEFENSE_REVISION
  COMPLETED_GRADED
  EXPIRED_CHANGE_TOPIC
}
```

```
Enum approval_status_type {
  PENDING
  APPROVED
  REJECTED
  NEEDS_REVISION
  RETURNED_FOR_REVISION
}
Enum event_type_enum {
  SEMPRO
  SIDANG
}
Enum event_result_enum {
  PENDING
  LULUS_TANPA_REVISI
  LULUS_BERSYARAT_REVISI
  TIDAK_LULUS
}
Table research_fields {
  id uuid [pk]
  code varchar(20) [unique, not null]
  name varchar(100) [not null]
  description text
}
Table users {
  id uuid [pk]
  identity_number varchar(30) [unique, not null, note: 'NIM atau NIP/NIDN']
  full_name varchar(150) [not null]
  email varchar(150) [unique, not null]
  phone_whatsapp varchar(25)
  password_hash varchar(255) [not null]
  role user_role [not null]
  research_field_id uuid [ref: > research_fields.id]
  supervision_quota int [default: 10]
  is_active boolean [default: true]
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]
}
Table siakad_student_records {
  id uuid [pk]
  student_id uuid [unique, not null, ref: - users.id]
  academic_advisor_id uuid [not null, ref: > users.id, note: 'Dosen Wali otomatis jadi Dospem
1']
  total_sks_completed int [not null, default: 0, note: 'Wajib >= 120 SKS']
  mandatory_courses_passed boolean [default: false]
  is_mbkm_research_completed boolean [default: false]
  mbkm_research_title varchar(255)
  mbkm_report_url varchar(255)
  is_thesis_krs_taken boolean [default: false, note: 'Cek otomatis saat daftar sidang']
  active_semester_code varchar(20)
  final_numeric_score decimal(5,2)
  final_letter_grade varchar(5)
  grade_established_at timestamp [note: 'Titik awal KPI K9']
  kajur_signed_by uuid [ref: > users.id]
  khs_published_at timestamp [note: 'Titik akhir KPI K9 & K10 (End Event)']
}
Table thesis_projects {
  id uuid [pk]
  student_id uuid [not null, ref: > users.id]
  entry_path entry_path_type [not null]
  research_field_id uuid [not null, ref: > research_fields.id]
  current_title varchar(300) [not null]
  supervisor_1_id uuid [not null, ref: > users.id]
  supervisor_2_id uuid [not null, ref: > users.id]
```

```
  project_status project_status_type [not null]
  first_topic_submitted_at timestamp [not null, note: 'Titik awal KPI K10 (Write-Once)']
  research_started_at timestamp
  min_defense_eligible_date date [note: 'Jeda minimal 2 bulan pasca Sempro']
  max_research_deadline_at timestamp [note: 'Batas maksimal 2 semester (P5)']
  deadline_warning_sent_at timestamp
  research_validated_by_sup1_at timestamp
  research_validated_by_sup2_at timestamp
  cancelled_reason text
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]
}
Table topic_submissions {
  id uuid [pk]
  thesis_project_id uuid [not null, ref: > thesis_projects.id]
  submission_cycle_number int [not null, default: 1, note: 'Siklus 1 untuk KPI K3']
  proposed_title varchar(300) [not null]
  proposed_supervisor_2_id uuid [not null, ref: > users.id]
  draft_proposal_file_url varchar(255) [not null]
  supporting_docs_url jsonb
  is_auto_format_valid boolean [default: false, note: 'Cek format otomatis (P1)']
  consultation_date_with_advisor date
  sup1_validation_status approval_status_type [default: 'PENDING']
  sup1_validated_at timestamp
  sup2_validation_status approval_status_type [default: 'PENDING']
  sup2_validated_at timestamp
  kaprodi_approval_status approval_status_type [default: 'PENDING']
  kaprodi_approved_at timestamp
  final_decision_status approval_status_type [default: 'PENDING']
  submitted_at timestamp [not null, note: 'Titik awal KPI K1']
  sla_deadline_at timestamp [not null, note: 'Boundary Timer 3 Hari Kerja']
  decided_at timestamp [note: 'Titik akhir KPI K1']
  rejection_notes text
}
Table guidance_logs {
  id uuid [pk]
  thesis_project_id uuid [not null, ref: > thesis_projects.id]
  supervisor_id uuid [not null, ref: > users.id]
  guidance_phase varchar(30) [not null, note: 'PRE_SEMPRO / RESEARCH_AND_PRE_DEFENSE']
  session_number int [not null]
  guidance_date date [not null]
  method varchar(20) [not null]
  discussion_summary text [not null]
  progress_file_url varchar(255)
  validation_status approval_status_type [default: 'PENDING']
  submitted_at timestamp [not null, note: 'Titik awal KPI K2']
  sla_deadline_at timestamp [not null, note: 'Boundary Timer 2 Hari Kerja']
  first_decision_at timestamp [note: 'Titik akhir KPI K2 (Write-Once)']
  approved_at timestamp
  lecturer_feedback text
}
Table rooms {
  id uuid [pk]
  room_code varchar(20) [unique, not null]
  room_name varchar(100) [not null]
  capacity int
  is_active boolean [default: true]
}
Table academic_events {
  id uuid [pk]
  thesis_project_id uuid [not null, ref: > thesis_projects.id]
  event_type event_type_enum [not null, note: 'SEMPRO / SIDANG']
  attempt_number int [not null, default: 1]
  manuscript_file_url varchar(255) [not null]
  verify_krs_and_prereq_status boolean [default: false, note: 'Cabang paralel sistem']
```

```
  prereq_verified_at timestamp
  sup1_approval_status approval_status_type [default: 'PENDING']
  sup1_approved_at timestamp
  sup2_approval_status approval_status_type [default: 'PENDING']
  sup2_approved_at timestamp
  kaprodi_approval_status approval_status_type [default: 'PENDING']
  kaprodi_approved_at timestamp
  registered_at timestamp [not null]
  ready_to_schedule_at timestamp [note: 'Titik awal KPI K4 & K7 (Parallel Join)']
  room_id uuid [ref: > rooms.id]
  scheduled_start_at timestamp
  scheduled_end_at timestamp
  actual_executed_at timestamp [note: 'Titik akhir KPI K4 & K7']
  event_result event_result_enum [default: 'PENDING']
  minutes_of_event_notes text
}
Table event_examiners {
  id uuid [pk]
  academic_event_id uuid [not null, ref: > academic_events.id]
  lecturer_id uuid [not null, ref: > users.id]
  examiner_role varchar(30) [not null]
  attendance_status varchar(30) [default: 'SCHEDULED']
  replaced_by_lecturer_id uuid [ref: > users.id]
}
Table revision_cycles {
  id uuid [pk]
  academic_event_id uuid [not null, ref: > academic_events.id]
  revision_stage event_type_enum [not null, note: 'SEMPRO (K5, K6) / SIDANG (K8)']
  cycle_number int [not null, default: 1, note: '1 = validasi pertama']
  revised_file_url varchar(255) [not null]
  student_change_log text
  submitted_at timestamp [not null]
  sla_deadline_at timestamp [not null, note: 'Boundary Timer 3 Hari Kerja']
  cycle_decision_status approval_status_type [default: 'PENDING']
  cycle_completed_at timestamp
}
Table revision_approvals {
  id uuid [pk]
  revision_cycle_id uuid [not null, ref: > revision_cycles.id]
  examiner_id uuid [not null, ref: > users.id]
  rubric_criteria_checklist jsonb
  revision_notes text
  approval_status approval_status_type [default: 'PENDING']
  validated_at timestamp
}
Table assessment_scores {
  id uuid [pk]
  academic_event_id uuid [not null, ref: > academic_events.id]
  evaluator_id uuid [not null, ref: > users.id]
  evaluator_type varchar(30) [not null]
  presentation_score decimal(5,2) [not null]
  mastery_score decimal(5,2) [not null]
  methodology_and_result_score decimal(5,2) [not null]
  writing_standard_score decimal(5,2) [not null]
  weighted_total_score decimal(5,2) [not null]
  submitted_at timestamp [default: `now()`]
}
Table sla_reminders {
  id uuid [pk]
  target_user_id uuid [not null, ref: > users.id]
  source_type varchar(50) [not null]
  source_record_id uuid [not null]
  channel varchar(20) [not null]
  message_body text [not null]
```

```
  triggered_at timestamp [default: `now()`]
  is_resolved boolean [default: false]
}
```

```
Table working_calendar {
  calendar_date date [pk]
  is_working_day boolean [not null, default: true]
  holiday_description varchar(150)
}
```

