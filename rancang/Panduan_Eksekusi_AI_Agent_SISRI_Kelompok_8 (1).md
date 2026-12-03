**TAHAP 5 (FINAL): PAKET PANDUAN EKSEKUSI FULLSTACK & KONTEKS AI AGENT (AI-READY KIT)** 

# **PANDUAN EKSEKUSI PEMBANGUNAN SISTEM, ARSITEKTUR FOLDER, KONTRAK AGENTS.md & URUTAN PROMPT AI CODING AGENT** 

Sistem Informasi Skripsi (SISRI) To-Be — Program Studi Teknik Informatika — Kelompok 8 UTM 

|**Bagian Dokumen**|**Kegunaan Langsung bagi Fullstack Developer & AI Coding Agent**|
|---|---|
|**Bab 1: Rekomendasi Tech Stack & Struktur Direktori**|Menetapkan struktur repositori monorepo/modular yang<br>memisahkan dengan tegas antara API Controller, Service Task<br>Otomatis, Background Worker SLA Timer, dan Komponen UI.|
|**Bab 2: Isi Lengkap File AGENTS.md / .cursorrules**|File instruksi sistem permanen yang wajib diletakkan di root folder<br>proyek agar AI Coding Agent (Cursor, Windsurf, Copilot, Claude<br>Code) mematuhi seluruh aturan BPMN To-Be, State Machine, dan<br>KPI K1–K10 tanpa berhalusinasi.|
|**Bab 3: Playbook Urutan Prompt Eksekusi (Fase 1 s.d. 6)**|6 blok prompt siap pakai (copy-paste) untuk menggerakkan AI<br>Agent membangun aplikasi secara bertahap dari Database &<br>Seeder hingga Dashboard Analitik KPI K1–K10.|
|**Bab 4: Checklist QA & Skenario Demo Presentasi**|Daftar pemeriksaan akhir dan urutan skenario demo 5 menit di<br>depan dosen penguji untuk membuktikan seluruh Pain Point (P1–<br>P8) dan Kontrak KPI (K1–K10) berfungsi nyata.|



## **1. Rekomendasi Tech Stack & Struktur Direktori Proyek** 

Dokumen perencanaan SISRI To-Be (Tahap 1 s.d. 4) dirancang bersifat framework-agnostic, namun agar AI Coding Agent dapat men-generate kode dengan kecepatan tertinggi dan minim bug, berikut adalah rekomendasi kombinasi stack dan struktur folder yang wajib diikuti: 

|**Lapisan Sistem**|**Opsi Stack A (TypeScript Fullstack -**<br>**Direkomendasikan)**|**Opsi Stack B (PHP Laravel Fullstack)**|
|---|---|---|
|**Database Utama**|PostgreSQL 15+ (Mendukung penuh UUID,<br>JSONB untuk checklist rubrik, & fungsi<br>calc_working_days)|PostgreSQL 15+ atau MySQL 8.0+|
|**ORM & Migration**|Prisma ORM atau Drizzle ORM (Type-safe<br>langsung dari schema.dbml)|Laravel Eloquent ORM & Migrations|
|**Backend REST API**|Next.js App Router API / NestJS / Express.js<br>(Mengikuti openapi_sisri_to_be-v2.yaml)|Laravel 11 API Controllers & FormRequests|
|**Background Worker (SLA)**|Node-Cron / BullMQ + Endpoint POST<br>/api/v1/system/timers/trigger-check|Laravel Scheduler (Console Kernel) +<br>Endpoint Trigger Demo|
|**Frontend UI & Chart**|Next.js / React + Tailwind CSS + shadcn/ui +<br>Recharts (untuk Grafik KPI K1–K10)|Laravel Inertia.js (React/Vue) atau Livewire<br>+ Tailwind CSS|



### **1.1 Struktur Direktori Repositori & Penempatan File Konteks AI** 

Sebelum memulai coding, Fullstack Developer wajib membuat folder docs/context/ di dalam repositori proyek dan meletakkan file-file spesifikasi yang telah kita buat agar AI Agent dapat membacanya melalui fitur @file mention: 

```
sisri-to-be-utm/
├── AGENTS.md                         # <--- WAJIB: Instruksi Utama AI Coding Agent (Salin dari
Bab 2)
├── .cursorrules                      # <--- WAJIB (Jika memakai Cursor): Isi sama dengan
```

```
AGENTS.md
├── docs/
│   └── context/
│       ├── schema.dbml               # Dari Tahap 3 (14 Tabel Lengkap)
│       ├── openapi_sisri_to_be-v2.yaml # Dari Tahap 4 (28 Endpoint REST API Lengkap)
│       ├── PRD_SISRI_To-Be.docx      # Dari Tahap 1 (Aturan Bisnis & State Machine)
│       └── Suplemen_RBAC_KPI.docx    # Dari Tahap 1 (22 User Stories & Query SQL KPI)
├── backend/ (atau src/server/)
│   ├── prisma/ (atau database/)
│   │   ├── schema.prisma             # Dikonversi otomatis oleh AI dari schema.dbml
│   │   └── seed.ts                   # 6 Skenario Data Dummy dari Tahap 3
│   ├── services/
│   │   ├── SiakadIntegrationService.ts # Cek >=120 SKS, Dosen Wali, Cek KRS, Push KHS (P1, P6,
P8)
│   │   ├── ParallelSchedulerService.ts # Parallel Join (+) & Auto-Booking Ruang/Penguji (P3,
P6)
│   │   ├── SlaBoundaryTimerWorker.ts   # Evaluasi TIMER-01 s.d. TIMER-05 (Non-Interrupting &
P5)
│   │   ├── GradingCalculatorService.ts # Kalkulasi nilai otomatis & trigger
grade_established_at (P8)
│   │   └── KpiAnalyticsService.ts      # Kalkulator Hari Kerja vs Hari Kalender (K1 s.d. K10)
│   ├── middlewares/
│   │   ├── authJwtMiddleware.ts
│   │   └── contextualRbacMiddleware.ts # Resolusi Dospem 1, Dospem 2, Penguji, Kaprodi, Kajur
│   └── controllers/                  # Implementasi 28 Endpoint sesuai openapi_sisri_to_be-
v2.yaml
└── frontend/ (atau src/app/)
    ├── components/
    │   ├── SlaTimerBadge.tsx         # Komponen 1: Hitung mundur SLA 2/3 Hari Kerja
    │   ├── ParallelApprovalTracker.tsx # Komponen 2: Live Tracker Parallel Gateway (+)
    │   ├── RevisionRubricModal.tsx   # Komponen 3: Checklist 4 Kriteria Rubrik Revisi (P4, P7)
    │   ├── GuidanceQuotaCard.tsx     # Komponen 4: Progress Bar N/4 Bimbingan Sempro (P2)
    │   ├── ResearchDeadlineBanner.tsx # Komponen 5: Banner Kontrol 2 Semester (P5)
    │   └── KpiContractDashboard.tsx  # Komponen 6: Grid 10 Kartu KPI K1-K10
    └── pages/ (atau app/)            # 18 Rute Halaman sesuai Sitemap Tahap 4
```

## **2. Isi Lengkap File AGENTS.md (Salin ke Root Folder Proyek)** 

Salin seluruh teks di dalam kotak di bawah ini dan simpan sebagai file bernama AGENTS.md (serta .cursorrules jika menggunakan Cursor IDE) di direktori paling luar (root) proyek Anda. File ini berfungsi sebagai 'otak pengawal' agar AI Coding Agent tidak pernah melenceng dari rancangan BPMN To-Be dan Kontrak KPI Kelompok 8: 

```
# AGENTS.md — System Architecture & Business Rules Guardrails
# Project: Sistem Informasi Skripsi (SISRI) To-Be — Kelompok 8 Teknik Informatika UTM
## 1. PROJECT IDENTITY & CORE OBJECTIVE
You are building the **To-Be Thesis Information System (SISRI)** integrated with **SIAKAD** for
Universitas Trunodjoyo Madura (Group 8).
Every line of code you write MUST strictly adhere to:
1. Database Schema: `docs/context/schema.dbml` (14 Tables — DO NOT invent, rename, or drop
tables/columns).
2. REST API Contract: `docs/context/openapi_sisri_to_be-v2.yaml` (28 Endpoints — follow exact
URL paths, HTTP methods, and error codes).
3. BPMN To-Be Automation, Pain Points (P1–P8), and KPI Contract Metrics (K1–K10).
## 2. STRICT STATE MACHINE RULES (`thesis_projects.project_status`)
Never allow a project to skip states. Enforce these exact state transitions in Backend Services
and Frontend UI Guards:
1. `TOPIC_SUBMISSION`: Initial state after student passes SIAKAD eligibility (`>= 120 SKS` &
mandatory courses passed, OR `is_mbkm_research_completed = true`).
2. `GUIDANCE_PROPOSAL`: Reached ONLY when `sup1_validation_status == APPROVED`,
`sup2_validation_status == APPROVED`, AND `kaprodi_approval_status == APPROVED`.
3. `SEMPRO_REGISTERED`: Reached when student registers for Sempro. **GUARD**: Reject with `422
MIN_GUIDANCE_NOT_MET` if count of `guidance_logs` with `guidance_phase = 'PRE_SEMPRO'` and
`validation_status = 'APPROVED'` is `< 4`.
4. `SEMPRO_REVISION`: Reached when Sempro result is `LULUS_BERSYARAT_REVISI`.
```

```
5. `RESEARCH_IN_PROGRESS`: Reached immediately if Sempro result is `LULUS_TANPA_REVISI`, OR
when all examiners approve the Sempro revision package (`cycle_decision_status = 'APPROVED'`).
Upon entering this state, automatically set:
   - `research_started_at = NOW()`
   - `min_defense_eligible_date = CURRENT_DATE + INTERVAL '2 months'`
   - `max_research_deadline_at = NOW() + INTERVAL '2 semesters'` (12 months)
6. `EXPIRED_CHANGE_TOPIC`: Interrupting state triggered if `NOW() > max_research_deadline_at`
while still in `RESEARCH_IN_PROGRESS`. Locks all menus except "Cancel & Change Topic".
7. `DEFENSE_REGISTERED`: Reached when student registers for Thesis Defense (Sidang).
**GUARDS**:
   - Both `research_validated_by_sup1_at` and `research_validated_by_sup2_at` MUST NOT be null.
   - `CURRENT_DATE >= min_defense_eligible_date` (otherwise reject with `422
DEFENSE_COOLDOWN_ACTIVE`).
   - `siakad_student_records.is_thesis_krs_taken == true` (otherwise reject with `422
KRS_THESIS_NOT_TAKEN`).
8. `DEFENSE_REVISION`: Reached when Defense result is `LULUS_BERSYARAT_REVISI`. (NOTE for P7:
Do NOT build a pre-upload validation step; students upload revision packages directly in a
single-door flow).
9. `COMPLETED_GRADED`: Final End Event reached when Kajur digitally signs the final grade and
the system pushes it to SIAKAD KHS (`khs_published_at = NOW()`).
```

```
## 3. PARALLEL GATEWAY (+) & ACID AUTO-SCHEDULING RULES (P3 & P6)
- **Sempro Registration (`POST /events/sempro/register`)**: Splits into Branch 1 (System
verifies `>= 4` approved logs & valid PDF) and Branch 2 (Parallel approval requests to Dospem
1, Dospem 2, and Kaprodi).
- **Defense Registration (`POST /events/defense/register`)**: Splits into Branch 1 (System
automatically verifies `is_thesis_krs_taken = true` in SIAKAD & 2-month cooldown) and Branch 2
(Sequential-parallel approval: Dospem 1 & 2 approve first -> unlocks Kaprodi approval).
- **Parallel Join (+) Execution**: The moment the final required approval is saved AND Branch 1
is valid, execute inside a single **ACID Database Transaction**:
  1. Set `academic_events.ready_to_schedule_at = NOW()` (Start of KPI K4 / K7).
```

```
  2. Query `rooms` (`is_active = true`) and `users` (`role = 'DOSEN'`) to find a conflict-free
time slot and assign examiners (`event_examiners`).
```

```
  3. Save `room_id`, `scheduled_start_at`, and `scheduled_end_at`.
```

```
## 4. BOUNDARY TIMER SLA RULES (NON-INTERRUPTING vs INTERRUPTING)
- **Working Days Calculation**: SLA deadlines (`sla_deadline_at`) MUST skip Saturdays, Sundays,
and dates where `working_calendar.is_working_day == false`.
  - Topic Validation (`TIMER-01`): `+3 working days` from `submitted_at`.
  - Guidance Log Validation (`TIMER-02`): `+2 working days` from `submitted_at`.
  - Sempro & Defense Revision Validation (`TIMER-03` & `TIMER-05`): `+3 working days` from
`submitted_at`.
- **Non-Interrupting Behavior**: When `NOW() > sla_deadline_at` for Timers 01, 02, 03, or 05,
the background worker (`POST /system/timers/trigger-check`) inserts a record into
`sla_reminders` and sends a reminder notification. **NEVER cancel or delete the pending task**.
## 5. IMMUTABLE KPI TIMESTAMP CONTRACT (K1–K10)
1. **Write-Once Rule for K2 (`guidance_logs.first_decision_at`)**: When a lecturer validates a
guidance log (`APPROVED` or `NEEDS_REVISION`), set `first_decision_at = NOW()` **ONLY IF
`first_decision_at IS NULL`**. Never overwrite it on subsequent edits.
2. **Write-Once Rule for K10 (`thesis_projects.first_topic_submitted_at`)**: Set when the
student submits their very first topic (`submission_cycle_number = 1`). Even if the topic is
rejected or expires after 2 semesters (`EXPIRED_CHANGE_TOPIC`), **NEVER reset
`first_topic_submitted_at`**.
3. **Cycle Tracking for K3, K5, K6, K8**:
```

```
   - Never overwrite a rejected `topic_submissions` or `revision_cycles` row. Always insert a
NEW row with `submission_cycle_number + 1` or `cycle_number + 1`.
   - K3 evaluates `submission_cycle_number == 1`. K5 & K8 evaluate `cycle_number == 1`. K6
counts total `revision_cycles` per student in Sempro.
4. **Unit Distinction**: K1, K2, K4, K7, and K9 MUST be calculated in **Working Days** (using
`working_calendar`). K10 MUST be calculated in **Full Calendar Days** (`khs_published_at -
first_topic_submitted_at`).
```

## **3. Playbook Urutan Prompt Eksekusi AI Agent (Fase 1 s.d. 6)** 

Jangan pernah meminta AI Coding Agent membangun seluruh aplikasi dalam satu prompt tunggal karena konteksnya akan terpotong dan menghasilkan kode yang tidak lengkap. Gunakan 6 Prompt Bertahap di bawah ini secara berurutan: 

**FASE 1: Setup Database, Fungsi Hari Kerja, & 6 Skenario Data Dummy (Seeder)** 

```
Baca file @AGENTS.md dan @docs/context/schema.dbml.
Tugas Anda pada Fase 1:
1. Buat skema database lengkap untuk ke-14 tabel persis sesuai @docs/context/schema.dbml
beserta seluruh Enum, Foreign Key, dan Database Index untuk kolom SLA (`sla_deadline_at`,
`max_research_deadline_at`).
2. Buat fungsi/helper kalkulasi Hari Kerja (`calcWorkingDays` dan `addWorkingDays`) yang
mengecualikan hari Sabtu, Minggu, dan tanggal libur pada tabel `working_calendar`.
3. Buat script Database Seeder (`seed`) yang mengisi ke-6 skenario data uji:
   - 4 Bidang minat (`RPL`, `IOT`, `KBJ`, `ML`), 3 ruangan aktif, dan kalender kerja 1 tahun.
   - Akun semua role (Mahasiswa, Dosen Wali/Dospem 1, Dospem 2 dengan kuota IoT penuh = 0 vs
tersedia = 5, Penguji, Kaprodi, Kajur, Admin Prodi).
   - Data SIAKAD mahasiswa: Mahasiswa Reguler layak (128 SKS), Mahasiswa kurang SKS (110 SKS),
dan Mahasiswa jalur MBKM Riset.
   - Mahasiswa siap daftar Sempro (punya 4 guidance_logs APPROVED) dan Mahasiswa siap daftar
Sidang (riset tervalidasi, jeda > 2 bulan, KRS aktif).
   - 2 data tugas PENDING yang melewati `sla_deadline_at` dan 1 proyek yang melewati batas 2
semester.
   - 8 data histori mahasiswa berstatus `COMPLETED_GRADED` lengkap dengan timestamp K1 s.d. K10
agar dashboard analitik langsung terisi.
Jalankan migrasi dan seeder, lalu pastikan tidak ada error.
```

**FASE 2: Autentikasi JWT, Integrasi SIAKAD, & Modul Pengajuan Topik (Solusi P1 | KPI K1, K3, K10)** 

```
Baca @AGENTS.md dan @docs/context/openapi_sisri_to_be-v2.yaml (fokus pada Modul 1 dan Modul 2).
Tugas Anda pada Fase 2:
1. Bangun endpoint `POST /api/v1/auth/login` lengkap dengan fitur Quick-Login Demo Switcher dan
Contextual RBAC Middleware (yang membedakan Dospem 1, Dospem 2, Penguji, Kaprodi, Kajur,
Admin).
2. Bangun endpoint `GET /api/v1/siakad/eligibility` (cek otomatis >= 120 SKS, MK wajib, jalur
MBKM Riset, & penarikan otomatis Dosen Wali sebagai Pembimbing 1) serta `GET
/api/v1/lecturers/availability` (filter bidang minat & kuota aktif).
3. Bangun endpoint `POST /api/v1/topics/submit` (validasi format PDF otomatis <= 15MB, set
`first_topic_submitted_at` write-once untuk K10, `submitted_at` untuk K1, dan `sla_deadline_at
= +3 hari kerja`) serta `PATCH /api/v1/topics/{id}/validate` (jika Dospem 1, Dospem 2, dan
Kaprodi APPROVED -> ubah status ke `GUIDANCE_PROPOSAL` & set `decided_at`; jika ada yang
REJECTED -> set `decided_at` dan buka siklus `submission_cycle_number + 1`).
4. Buat halaman Frontend `/login`, `/mahasiswa/dashboard`, `/mahasiswa/inisiasi-topik`, dan tab
Validasi Topik di `/dosen/antrean-validasi` lengkap dengan komponen `<SlaTimerBadge />`.
```

### **FASE 3: Modul Log Bimbingan Terpusat & Penghitung Syarat Sempro (Solusi P2 | KPI K2)** 

```
Baca @AGENTS.md dan @docs/context/openapi_sisri_to_be-v2.yaml (fokus pada Modul 3).
Tugas Anda pada Fase 3:
```

```
1. Bangun endpoint `POST /api/v1/guidance-logs` (set `submitted_at` dan `sla_deadline_at = +2
hari kerja`) dan `GET /api/v1/guidance-logs` (kembalikan daftar log beserta counter jumlah log
`PRE_SEMPRO` yang berstatus `APPROVED`).
2. Bangun endpoint `PATCH /api/v1/guidance-logs/{id}/validate` oleh Dosen Pembimbing. WAJIB
patuhi aturan KPI K2: kunci kolom `first_decision_at = NOW()` HANYA JIKA nilainya masih `NULL`
(write-once), baik saat dosen memilih `APPROVED` maupun `NEEDS_REVISION`.
3. Buat halaman Frontend `/mahasiswa/bimbingan` lengkap dengan komponen `<GuidanceQuotaCard />`
(Progress Bar X/4 bimbingan disetujui) dan tab Validasi Bimbingan pada portal Dosen.
```

### **FASE 4: Engine Parallel Gateway (+), Auto-Scheduling Sempro/Sidang, & Kontrol 2 Semester (P3, P5, P6 | K4, K7)** 

```
Baca @AGENTS.md dan @docs/context/openapi_sisri_to_be-v2.yaml (fokus pada Modul 4, 6, dan 7).
Tugas Anda pada Fase 4:
1. Bangun `ParallelSchedulerService` dan endpoint pendaftaran Sempro (`POST
/events/sempro/register`, `PATCH /events/sempro/{id}/approve`, `POST
/events/sempro/{id}/result`). Pastikan guard `< 4 bimbingan` menolak pendaftaran dengan `422
MIN_GUIDANCE_NOT_MET`.
2. Bangun endpoint kontrol riset (`PATCH /projects/{id}/validate-research`, `POST
/projects/{id}/change-topic`) dan pendaftaran Sidang (`POST /events/defense/register`,
`PATCH /events/defense/{id}/approve`, `POST /events/defense/{id}/result`). Pastikan guard jeda
2 bulan (`DEFENSE_COOLDOWN_ACTIVE`) dan cek otomatis KRS Skripsi SIAKAD
(`KRS_THESIS_NOT_TAKEN`) berjalan di Cabang Paralel 1, serta persetujuan berjenjang Dospem ->
Kaprodi berjalan di Cabang Paralel 2.
3. Saat Parallel Join (+) tercapai pada Sempro maupun Sidang, jalankan transaksi ACID untuk
mengunci `ready_to_schedule_at = NOW()` (awal K4/K7) dan mengalokasikan ruangan serta dosen
penguji bebas bentrok secara otomatis. Tambahkan juga endpoint `PATCH /events/{id}/replace-
examiner` untuk ganti penguji darurat hari-H.
4. Buat halaman Frontend `/mahasiswa/sempro`, `/mahasiswa/riset-monitoring`,
`/mahasiswa/sidang`, `/dosen/jadwal-ujian`, `/kaprodi/persetujuan`, dan `/admin/manajemen-
jadwal` lengkap dengan komponen `<ParallelApprovalTracker />` dan `<ResearchDeadlineBanner />`.
```

### **FASE 5: Siklus Revisi Satu Pintu Berbasis Rubrik & Publikasi Nilai KHS SIAKAD (P4, P7, P8 | K5, K6, K8, K9, K10)** 

```
Baca @AGENTS.md dan @docs/context/openapi_sisri_to_be-v2.yaml (fokus pada Modul 5, 8, dan 9).
Tugas Anda pada Fase 5:
1. Bangun endpoint unggah & validasi revisi Sempro (`POST /revisions/sempro/upload`, `PATCH
/revisions/{cycle_id}/validate`) dan Sidang (`POST /revisions/defense/upload`, `PATCH
/revisions/defense/{cycle_id}/validate`). Gunakan checklist rubrik 4 kriteria pada
`revision_approvals`. Jika semua penguji memilih `APPROVED`, tutup siklus sebagai `APPROVED`
(untuk Sempro: transisi ke `RESEARCH_IN_PROGRESS` & set timer 2 bulan/2 semester; untuk Sidang:
picu pengecekan nilai akhir). Jika ada penguji memilih `RETURNED_FOR_REVISION`, tutup siklus
dan wajibkan unggah siklus baru (`cycle_number + 1`).
2. Bangun endpoint penilaian `POST /assessments/{event_id}/scores`. Begitu seluruh pembimbing &
penguji selesai mengisi nilai komponen DAN revisi sidang selesai, otomatis hitung nilai akhir
angka & huruf, simpan ke `siakad_student_records`, dan kunci `grade_established_at = NOW()`
(awal K9).
3. Bangun endpoint pengesahan Kajur `POST /siakad/khs/{project_id}/sign-publish` yang
mempublikasikan nilai ke KHS SIAKAD, mengubah status proyek menjadi `COMPLETED_GRADED`, dan
mengunci `khs_published_at = NOW()` (akhir K9 & K10).
4. Buat halaman Frontend `/mahasiswa/revisi-sempro`, `/mahasiswa/revisi-sidang`,
`/mahasiswa/khs-nilai`, `/dosen/validasi-revisi` (dengan `<RevisionRubricModal />`), dan
`/kajur/pengesahan-khs`.
```

### **FASE 6: Background Worker SLA Timer & Dashboard Analitik Kontrak KPI K1–K10 (Modul 10)** 

```
Baca @AGENTS.md, @docs/context/Suplemen_RBAC_KPI.docx (Bagian 3 Query SQL KPI), dan
@docs/context/openapi_sisri_to_be-v2.yaml (Modul 10).
Tugas Anda pada Fase 6:
1. Bangun `SlaBoundaryTimerWorker` dan hubungkan ke cron job serta endpoint `POST
/api/v1/system/timers/trigger-check`. Worker ini harus:
   - Mengecek `topic_submissions` (SLA 3 hari kerja), `guidance_logs` (SLA 2 hari kerja), dan
`revision_cycles` (SLA 3 hari kerja) yang masih `PENDING` dan melewati `sla_deadline_at`, lalu
mencatat log ke `sla_reminders` tanpa membatalkan tugas (Non-Interrupting).
   - Mengecek `thesis_projects` berstatus `RESEARCH_IN_PROGRESS` untuk mengirim peringatan dini
H-60/H-30/H-14 dan mengubah status menjadi `EXPIRED_CHANGE_TOPIC` jika melewati
`max_research_deadline_at` (Interrupting 2 Semester).
2. Bangun endpoint `GET /api/v1/analytics/kpi-summary` yang menghitung secara real-time ke-10
metrik Kontrak KPI (K1 s.d. K10) sesuai rumus resmi Kelompok 8 (K1, K2, K4, K7, K9 dalam Hari
Kerja; K3, K5, K8 dalam Persentase %; K6 dalam Siklus/Mahasiswa; K10 dalam Hari Kalender
Penuh).
3. Buat halaman Frontend `/kaprodi/dashboard-kpi` (lengkap dengan komponen
`<KpiContractDashboard />` 10 kartu metrik & grafik perbandingan) serta halaman `/admin/master-
```

```
kalender-timer` (lengkap dengan tombol "Trigger Simulasi SLA Timer Sekarang" untuk keperluan
demo presentasi).
```

## **4. Checklist Verifikasi Akhir (Definition of Done) & Alur Demo** 

Sebelum aplikasi diserahkan atau dipresentasikan, pastikan ke-8 poin pemeriksaan berikut telah tercentang: 

|**No**|**Komponen BPI & KPI yang Diuji**|**Cara Verifikasi Cepat di Aplikasi**<br>**(Acceptance Test)**|
|---|---|---|
|**1**|Start Event & P1 (Standarisasi Topik + K1,<br>K3)|Login sebagai Mahasiswa B (110 SKS) -><br>Form terkunci otomatis. Login sebagai<br>Mahasiswa A (128 SKS) -> Dosen Wali<br>otomatis menjadi Dospem 1, dosen IoT<br>kuota 0 tidak bisa dipilih, upload PDF<br>memicu SLA 3 hari kerja.|
|**2**|P2 (Log Bimbingan Terpusat + K2 Write-<br>Once)|Login sebagai Dosen -> Validasi log<br>bimbingan pertama kali -><br>`first_decision_at` terisi. Minta mahasiswa<br>edit log lalu validasi ulang -> pastikan nilai<br>`first_decision_at` awal TIDAK berubah.|
|**3**|P3 (Parallel Gateway Sempro & Auto-<br>Schedule + K4)|Login sebagai Mahasiswa D (4 log<br>APPROVED) -> Daftar Sempro. Login<br>sebagai Dospem & Kaprodi -> Klik Setuju -><br>Begitu persetujuan terakhir diklik, jadwal &<br>ruangan Sempro langsung terbit otomatis.|
|**4**|P4 & P7 (Revisi Satu Pintu & Rubrik Standar<br>+ K5, K6, K8)|Login sebagai Dosen Penguji -> Buka paket<br>revisi -> Tombol ACC terkunci sebelum ke-4<br>checkbox rubrik dicentang. Jika ditolak 1<br>penguji, mahasiswa wajib unggah siklus<br>ke-2 (`cycle_number = 2`).|
|**5**|P5 (Kontrol Penelitian 2 Semester + K10)|Buka halaman `/admin/master-kalender-<br>timer` -> Klik tombol 'Trigger Simulasi SLA<br>Timer' -> Proyek mahasiswa yang melewati<br>2 semester otomatis berubah menjadi<br>`EXPIRED_CHANGE_TOPIC` dan menu<br>terkunci.|
|**6**|P6 (Parallel Gateway Sidang & Cek KRS<br>SIAKAD + K7)|Login sebagai Mahasiswa E -> Daftar Sidang<br>-> Tracker menampilkan Cabang 1 (KRS<br>Skripsi SIAKAD = Aktif & Jeda 2 Bulan =<br>Lulus) berjalan paralel dengan Cabang 2<br>(Persetujuan Dospem -> Kaprodi).|
|**7**|P8 (Kalkulasi Nilai Otomatis & Push KHS<br>SIAKAD + K9, K10)|Seluruh penguji submit nilai komponen -><br>Nilai angka & huruf langsung muncul<br>(`grade_established_at`). Login sebagai<br>Kajur -> Klik Sahkan KHS -> Nilai tampil di<br>KHS Mahasiswa (`khs_published_at`).|
|**8**|Dashboard Evaluasi Kontrak KPI (K1 s.d.<br>K10)|Login sebagai Kaprodi -> Buka<br>`/kaprodi/dashboard-kpi` -> Ke-10 kartu<br>KPI tampil lengkap dengan satuan yang<br>tepat (Hari Kerja vs Persen vs Siklus vs Hari<br>Kalender).|



