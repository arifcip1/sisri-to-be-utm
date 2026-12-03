**TAHAP 4: DOKUMEN KONTRAK ANTARMUKA & REST API (FRONTEND-BACKEND CONTRACT)** 

# **SPESIFIKASI REST API & KONTRAK PAYLOAD JSON** 

# **SISTEM INFORMASI SKRIPSI (SISRI) TO-BE** 

Program Studi Teknik Informatika — Universitas Trunodjoyo Madura (Kelompok 8) 

|**Atribut Kontrak API**|**Spesifikasi Teknis**|
|---|---|
|**Standar Arsitektur & Format**|RESTful API (OpenAPI 3.0.3) dengan format pertukaran data JSON<br>& Multipart/Form-Data (khusus unggah berkas PDF)|
|**Skema Autentikasi & RBAC**|Bearer Token (JWT) pada Header Authorization. Payload token<br>memuat user_id, role, dan kontekstual pembimbing/penguji.|
|**Integrasi Proses Bisnis (BPI)**|Mendukung penuh otomatisasi Service Task BPMN To-Be, Parallel<br>Gateway (+), Boundary Timer SLA, dan perekaman Timestamp KPI<br>(K1–K10)|
|**Target Pengguna**|Fullstack Developer & AI Coding Agent (Cursor, Windsurf, GitHub<br>Copilot)|



## **1. Standar Konvensi Envelope JSON & Penanganan Error** 

Seluruh endpoint Backend wajib mengembalikan format JSON terstandar agar Frontend dapat menangani state loading, notifikasi sukses, dan pesan validasi error secara seragam di seluruh halaman. 

### **1.1 Struktur Response Sukses (HTTP 200 / 201)** 

```
{
  "success": true,
  "message": "Operasi berhasil dijalankan",
  "data": { ... },
  "meta": {
    "timestamp": "2026-11-12T08:30:00+07:00",
    "kpi_tracked": ["K1", "K3"],
    "project_status": "TOPIC_SUBMISSION"
  }
}
```

### **1.2 Struktur Response Gagal & Pelanggaran Guard State Machine (HTTP 400 / 403 / 422)** 

```
{
  "success": false,
  "error_code": "PREREQUISITE_NOT_MET",
  "message": "Mahasiswa belum memenuhi syarat minimal 4 log bimbingan berstatus APPROVED untuk
mendaftar Seminar Proposal.",
  "details": {
    "current_approved_logs": 2,
    "required_approved_logs": 4,
    "current_project_status": "GUIDANCE_PROPOSAL"
  }
}
```

|**HTTP Status**|**Kode Error (error_code)**|**Kondisi Pemicu pada Proses Bisnis SISRI**<br>**To-Be**|
|---|---|---|
|**400 Bad Request**|INVALID_FILE_FORMAT|Berkas yang diunggah bukan PDF atau<br>melebihi ukuran maksimal 15 MB (Service<br>Task Validasi Format P1).|



|**HTTP Status**|**Kode Error (error_code)**|**Kondisi Pemicu pada Proses Bisnis SISRI**<br>**To-Be**|
|---|---|---|
|**401 Unauthorized**|TOKEN_EXPIRED_OR_INVALID|Pengguna belum login atau sesi JWT telah<br>habis.|
|**403 Forbidden**|ROLE_ACCESS_DENIED|Aktor mencoba mengakses endpoint di<br>luar wewenang RBAC (misal Mahasiswa<br>memanggil endpoint validasi dosen).|
|**409 Conflict**|ROOM_SCHEDULE_CONFLICT|Terjadi bentrok jadwal ruangan atau dosen<br>penguji pada jam yang sama saat transaksi<br>alokasi jadwal.|
|**422 Unprocessable**|SKS_OR_MK_NOT_ELIGIBLE|Total SKS < 120 atau mata kuliah wajib<br>belum lulus saat cek prasyarat SIAKAD<br>(Start Event Reguler).|
|**422 Unprocessable**|SUPERVISOR_QUOTA_FULL|Kuota bimbingan aktif calon Dosen<br>Pembimbing 2 (supervision_quota) telah<br>penuh.|
|**422 Unprocessable**|MIN_GUIDANCE_NOT_MET|Jumlah log bimbingan fase PRE_SEMPRO<br>yang berstatus APPROVED masih kurang<br>dari 4 kali.|
|**422 Unprocessable**|DEFENSE_COOLDOWN_ACTIVE|Tanggal pendaftaran sidang belum<br>melewati jeda minimal 2 bulan pasca-<br>Sempro (min_defense_eligible_date).|
|**422 Unprocessable**|KRS_THESIS_NOT_TAKEN|Mahasiswa belum mengambil mata kuliah<br>Skripsi pada KRS semester aktif di SIAKAD<br>(is_thesis_krs_taken = false).|
|**422 Unprocessable**|RESEARCH_DEADLINE_EXPIRED|Durasi penelitian telah melewati batas<br>maksimal 2 semester<br>(max_research_deadline_at); wajib ganti<br>topik.|



## **2. Katalog Endpoint REST API per Modul (28 Endpoint)** 

Tabel berikut memetakan seluruh endpoint yang dibutuhkan dari awal inisiasi skripsi hingga publikasi nilai KHS dan monitoring KPI: 

|**Method & URL Path**|**Aktor (RBAC)**|**Deskripsi Fungsi, Efek State**<br>**Machine & Pemicu KPI**|**Pain Point & KPI**|
|---|---|---|---|
|**POST /api/v1/auth/login**|Semua Aktor|Autentikasi NIM/NIP &<br>password; mengembalikan JWT<br>token beserta profil peran<br>kontekstual.|Auth & RBAC|
|**GET /api/v1/siakad/eligibility**|MAHASISWA|Service Task cek otomatis<br>syarat >= 120 SKS, kelulusan<br>MK wajib, status MBKM Riset,<br>& menarik Dosen Wali otomatis<br>sebagai Pembimbing 1.|Start Event|
|**GET**<br>**/api/v1/lecturers/availability**|MAHASISWA|Menampilkan direktori calon<br>Dosen Pembimbing 2<br>berdasarkan bidang keahlian<br>(research_fields) dan sisa kuota|P1 (Standarisasi)|



|**Method & URL Path**|**Aktor (RBAC)**|**Deskripsi Fungsi, Efek State**<br>**Machine & Pemicu KPI**|**Pain Point & KPI**|
|---|---|---|---|
|||bimbingan aktif.||
|**POST /api/v1/topics/submit**|MAHASISWA|Mengirim pengajuan topik<br>(Reguler/MBKM). Menjalankan<br>Service Task validasi format<br>PDF, set<br>first_topic_submitted_at (jika<br>siklus 1), submitted_at, dan<br>sla_deadline_at (+3 hari kerja).|P1 | K1, K3, K10|
|**GET**<br>**/api/v1/topics/submissions**|DOSEN, KAPRODI, MAHASISWA|Mengambil daftar pengajuan<br>topik sesuai peran beserta<br>indikator sisa waktu SLA Timer.|P1 | K1, K3|
|**PATCH**<br>**/api/v1/topics/{id}/validate**|DOSEN (Dospem 1 & 2),<br>KAPRODI|Memvalidasi pengajuan topik<br>(APPROVED / REJECTED). Jika<br>ketiganya APPROVED -> ubah<br>status ke<br>GUIDANCE_PROPOSAL &<br>rekam decided_at. Jika ada<br>REJECTED -> rekam decided_at<br>& buka siklus baru.|P1 | K1, K3|
|**POST /api/v1/guidance-logs**|MAHASISWA|Menginput log catatan<br>bimbingan dan unggah draf<br>progres. Set submitted_at dan<br>sla_deadline_at (+2 hari kerja).|P2 | K2|
|**GET /api/v1/guidance-logs**|MAHASISWA, DOSEN|Menampilkan riwayat log<br>bimbingan beserta penghitung<br>jumlah log berstatus<br>APPROVED (syarat >= 4 untuk<br>Sempro).|P2 | K2|
|**PATCH /api/v1/guidance-**<br>**logs/{id}/validate**|DOSEN (Dospem 1 & 2)|Memvalidasi log (APPROVED /<br>NEEDS_REVISION). Saat<br>pertama kali divalidasi, sistem<br>wajib mengunci timestamp<br>first_decision_at (write-once)<br>untuk KPI K2.|P2 | K2|
|**POST**<br>**/api/v1/events/sempro/regist**<br>**er**|MAHASISWA|Mendaftar Seminar Proposal.<br>Memicu Parallel Split (+): (1)<br>Service Task verifikasi syarat >=<br>4 bimbingan & berkas PDF, (2)<br>Kirim request approval ke<br>Dospem 1, Dospem 2, dan<br>Kaprodi.|P3 | K4|
|**PATCH**<br>**/api/v1/events/sempro/{id}/a**<br>**pprove**|DOSEN (Dospem), KAPRODI|Memberikan persetujuan<br>pendaftaran Sempro. Jika<br>Parallel Join (+) terpenuhi,<br>otomatis rekam<br>ready_to_schedule_at dan<br>jalankan Service Task Auto-<br>Schedule Ruangan & Dosen<br>Penguji.|P3 | K4|
|**PATCH**<br>**/api/v1/events/{id}/replace-**<br>**examiner**|ADMIN_PRODI, KAPRODI|Mengganti dosen penguji yang<br>berhalangan hadir pada hari-H<br>pelaksanaan Sempro/Sidang<br>secara instan tanpa|P3, P6|



|**Method & URL Path**|**Aktor (RBAC)**|**Deskripsi Fungsi, Efek State**<br>**Machine & Pemicu KPI**|**Pain Point & KPI**|
|---|---|---|---|
|||membatalkan jadwal.||
|**POST**<br>**/api/v1/events/sempro/{id}/r**<br>**esult**|DOSEN (Penguji)|Merekam actual_executed_at<br>(akhir K4) dan menetapkan<br>keputusan Sempro<br>(LULUS_TANPA_REVISI,<br>LULUS_BERSYARAT_REVISI,<br>atau TIDAK_LULUS / Sempro<br>Ulang).|P3 | K4|
|**POST**<br>**/api/v1/revisions/sempro/upl**<br>**oad**|MAHASISWA|Mengunggah paket revisi<br>proposal satu pintu. Membuat<br>baris revision_cycles baru<br>(cycle_number = 1, 2...) dan set<br>sla_deadline_at (+3 hari kerja).|P4 | K5, K6|
|**PATCH**<br>**/api/v1/revisions/{cycle_id}/v**<br>**alidate**|DOSEN (Penguji)|Memvalidasi paket revisi<br>menggunakan checklist rubrik<br>standar. Jika seluruh penguji<br>APPROVED -> transisi ke<br>RESEARCH_IN_PROGRESS, set<br>min_defense_eligible_date (+2<br>bln) &<br>max_research_deadline_at (+2<br>smt).|P4 | K5, K6|
|**PATCH**<br>**/api/v1/projects/{id}/validate-**<br>**research**|DOSEN (Dospem 1 & 2)|Memvalidasi kelayakan hasil<br>penelitian mahasiswa sebagai<br>syarat membuka pendaftaran<br>Sidang Skripsi.|P5 | K10|
|**POST**<br>**/api/v1/projects/{id}/change-**<br>**topic**|MAHASISWA|Membatalkan topik lama yang<br>melewati batas waktu 2<br>semester<br>(EXPIRED_CHANGE_TOPIC) dan<br>menginisiasi topik baru tanpa<br>menghapus<br>first_topic_submitted_at awal.|P5 | K10|
|**POST**<br>**/api/v1/events/defense/regist**<br>**er**|MAHASISWA|Mendaftar Sidang Skripsi &<br>unggah Naskah Final. Memicu<br>Parallel Split (+): (1) Service<br>Task Cek Otomatis KRS Skripsi<br>SIAKAD & jeda 2 bulan, (2)<br>Request persetujuan<br>berjenjang Dospem -> Kaprodi.|P6 | K7|
|**PATCH**<br>**/api/v1/events/defense/{id}/a**<br>**pprove**|DOSEN (Dospem), KAPRODI|Persetujuan berjenjang Sidang.<br>Saat Dospem setuju -> aktifkan<br>antrean Kaprodi. Saat Kaprodi<br>setuju & KRS SIAKAD valid<br>(Parallel Join +) -> rekam<br>ready_to_schedule_at & Auto-<br>Schedule Sidang.|P6 | K7|
|**POST**<br>**/api/v1/events/defense/{id}/r**<br>**esult**|DOSEN (Penguji)|Merekam actual_executed_at<br>(akhir K7) dan hasil sidang<br>(LULUS_TANPA_REVISI,<br>LULUS_BERSYARAT_REVISI,<br>atau TIDAK_LULUS -> otomatis<br>jadwalkan Sidang Ulang 1–2<br>minggu).|P6 | K7|



|**Method & URL Path**|**Aktor (RBAC)**|**Deskripsi Fungsi, Efek State**<br>**Machine & Pemicu KPI**|**Pain Point & KPI**|
|---|---|---|---|
|**POST**<br>**/api/v1/revisions/defense/upl**<br>**oad**|MAHASISWA|Mengunggah paket revisi<br>pascasidang satu pintu<br>(menghapus duplikasi Validasi<br>Pra-Upload As-Is). Set<br>cycle_number &<br>sla_deadline_at (+3 hari kerja).|P7 | K8|
|**PATCH**<br>**/api/v1/revisions/defense/{cy**<br>**cle_id}/validate**|DOSEN (Penguji)|Memvalidasi revisi sidang<br>dengan rubrik standar. Jika<br>seluruh penguji APPROVED dan<br>nilai lengkap -> otomatis<br>panggil Service Task Kalkulasi<br>Nilai Akhir.|P7 | K8|
|**POST**<br>**/api/v1/assessments/{event_i**<br>**d}/scores**|DOSEN (Dospem & Penguji)|Menginput nilai komponen<br>(Presentasi, Penguasaan<br>Materi, Metodologi, Penulisan).<br>Jika seluruh penilai sudah<br>submit & revisi beres -><br>otomatis hitung nilai akhir &<br>rekam grade_established_at<br>(awal K9).|P8 | K9|
|**POST**<br>**/api/v1/siakad/khs/{project_i**<br>**d}/sign-publish**|KAJUR|Pengesahan digital KHS oleh<br>Ketua Jurusan yang langsung<br>memicu Service Task publikasi<br>nilai real-time ke KHS SIAKAD,<br>mengubah status ke<br>COMPLETED_GRADED, &<br>merekam khs_published_at<br>(akhir K9 & K10).|P8 | K9, K10|
|**GET /api/v1/analytics/kpi-**<br>**summary**|KAPRODI, ADMIN_PRODI|Menghitung dan menampilkan<br>capaian real-time Kontrak KPI<br>K1–K10 lengkap dengan<br>perbandingan Hari Kerja vs Hari<br>Kalender.|Evaluasi K1–K10|
|**POST**<br>**/api/v1/system/timers/trigger**<br>**-check**|SYSTEM_WORKER,<br>ADMIN_PRODI|Endpoint pemicu Background<br>Worker (bisa dipanggil Cron Job<br>atau tombol Simulasi Demo)<br>untuk mengecek seluruh SLA<br>Timer (TIMER-01 s.d.<br>TIMER-05) & mengirim<br>reminder otomatis.|SLA Timers P1–P7|
|**GET /api/v1/master/working-**<br>**calendar**|ADMIN_PRODI|Mengambil daftar kalender hari<br>kerja dan hari libur resmi untuk<br>perhitungan KPI K1, K2, K4, K7,<br>dan K9.|Kalender Kerja|
|**POST**<br>**/api/v1/master/working-**<br>**calendar**|ADMIN_PRODI|Menambahkan atau<br>memperbarui tanggal libur<br>nasional/akademik pada tabel<br>working_calendar.|Kalender Kerja|



## **3. Rincian Kontrak Payload JSON pada 6 Proses Kritis** 

### **3.1 Pengajuan Topik & Validasi Format Otomatis (POST /api/v1/topics/submit)** 

- **Content-Type:** multipart/form-data (mengirim file PDF beserta metadata topik) 

```
// REQUEST FORM-DATA:
entry_path: "REGULER"
research_field_id: "b3a1c2d4-5678-4e9f-8a1b-2c3d4e5f6a7b"
proposed_title: "Optimasi Penjadwalan Sidang Skripsi Menggunakan Algoritma Genetika"
proposed_supervisor_2_id: "d9f8e7c6-5432-4a1b-9c8d-7e6f5a4b3c2d"
consultation_date_with_advisor: "2026-11-10"
draft_proposal_file: [Binary PDF File - Max 15MB]
// RESPONSE 201 CREATED:
{
  "success": true,
  "message": "Pengajuan topik berhasil dikirim dan lolos validasi format otomatis.",
  "data": {
    "thesis_project_id": "a1b2c3d4-1111-4222-8333-444455556666",
    "topic_submission_id": "f1e2d3c4-9999-4888-8777-666655554444",
    "submission_cycle_number": 1,
    "is_auto_format_valid": true,
    "supervisor_1_auto_assigned": {
      "id": "c1d2e3f4-0000-4111-8222-333344445555",
      "full_name": "Dr. Budi Santoso, S.Kom., M.T."
    },
    "project_status": "TOPIC_SUBMISSION",
    "timestamps": {
      "first_topic_submitted_at": "2026-11-12T09:00:00+07:00",
      "submitted_at": "2026-11-12T09:00:00+07:00",
      "sla_deadline_at": "2026-11-17T09:00:00+07:00"
    }
  }
}
```

### **3.2 Validasi Log Bimbingan & Kunci Keputusan Pertama (PATCH /api/v1/guidance-logs/{id}/validate)** 

```
// REQUEST JSON (Oleh Dosen Pembimbing):
{
  "validation_status": "APPROVED",
  "lecturer_feedback": "Bab 1 dan Bab 2 sudah sesuai, lanjutkan perancangan dataset."
}
// RESPONSE 200 OK:
{
  "success": true,
  "message": "Log bimbingan berhasil divalidasi.",
  "data": {
    "guidance_log_id": "11223344-5566-4778-8990-aabbccddeeff",
    "validation_status": "APPROVED",
    "submitted_at": "2026-11-13T10:00:00+07:00",
    "first_decision_at": "2026-11-14T14:20:00+07:00",
    "working_days_duration_k2": 1.18,
    "sempro_eligibility_progress": {
      "approved_pre_sempro_logs": 4,
      "required_logs": 4,
      "can_register_sempro": true
    }
  }
}
```

### **3.3 Persetujuan Paralel Sidang & Auto-Scheduling (PATCH /api/v1/events/defense/{id}/approve)** 

Endpoint ini mengimplementasikan logika Parallel Gateway (+) pada pendaftaran Sidang Skripsi. Ketika Kaprodi memberikan persetujuan dan cabang paralel pengecekan KRS SIAKAD sudah bernilai true, sistem langsung mengalokasikan jadwal dan ruangan. 

```
// REQUEST JSON (Oleh Kaprodi):
{
  "approval_status": "APPROVED",
  "notes": "Syarat akademik dan publikasi terpenuhi, setuju dijadwalkan."
}
// RESPONSE 200 OK (Saat Parallel Join + Terpenuhi):
{
  "success": true,
  "message": "Seluruh syarat paralel terpenuhi. Sistem telah mengalokasikan jadwal dan ruangan
sidang secara otomatis.",
  "data": {
    "academic_event_id": "77889900-aabb-4ccd-8eef-112233445566",
    "event_type": "SIDANG",
    "parallel_branches": {
      "branch_1_siakad_krs_and_cooldown_valid": true,
      "branch_2_sup1_approval": "APPROVED",
      "branch_2_sup2_approval": "APPROVED",
      "branch_2_kaprodi_approval": "APPROVED",
      "is_parallel_join_completed": true
    },
    "ready_to_schedule_at": "2026-11-18T11:00:00+07:00",
    "auto_allocated_schedule": {
      "room_id": "r001-lab-rpl",
      "room_code": "R-SIDANG-UTM-01",
      "scheduled_start_at": "2026-11-23T09:00:00+07:00",
      "scheduled_end_at": "2026-11-23T11:00:00+07:00",
      "examiners": [
        { "lecturer_id": "lec-101", "name": "Rika Yunitarini, ST., MT.", "role":
"KETUA_PENGUJI" },
        { "lecturer_id": "lec-102", "name": "Dr. Ahmad Fauzi, M.Kom.", "role":
"ANGGOTA_PENGUJI_1" }
      ]
    }
  }
}
```

### **3.4 Validasi Paket Revisi dengan Rubrik Standar (PATCH /api/v1/revisions/{cycle_id}/validate)** 

```
// REQUEST JSON (Oleh Dosen Penguji):
{
  "rubric_criteria_checklist": {
    "kesesuaian_rumusan_masalah": true,
    "kelengkapan_metodologi_dan_dataset": true,
    "tata_tulis_dan_sitasi_jurnal": true,
    "perbaikan_sesuai_berita_acara": true
  },
  "approval_status": "APPROVED",
  "revision_notes": "Seluruh poin revisi pada saat seminar telah diperbaiki dengan tepat."
}
// RESPONSE 200 OK:
{
  "success": true,
  "message": "Validasi revisi berhasil disimpan. Seluruh penguji telah menyetujui paket revisi
ini.",
  "data": {
    "revision_cycle_id": "cyc-001",
    "revision_stage": "SEMPRO",
    "cycle_number": 1,
    "cycle_decision_status": "APPROVED_COMPLETE",
```

```
    "cycle_completed_at": "2026-11-26T15:00:00+07:00",
    "is_first_cycle_approved_k5": true,
    "new_project_status": "RESEARCH_IN_PROGRESS",
    "research_control_timers": {
      "research_started_at": "2026-11-26T15:00:00+07:00",
      "min_defense_eligible_date": "2027-01-26",
      "max_research_deadline_at": "2027-11-26T23:59:59+07:00"
    }
  }
}
```

### **3.5 Kalkulasi Nilai & Publikasi Otomatis ke KHS SIAKAD (POST /api/v1/siakad/khs/{project_id}/signpublish)** 

```
// REQUEST JSON (Oleh Ketua Jurusan):
{
  "digital_signature_pin": "889900",
  "confirmation": true
}
// RESPONSE 200 OK (End Event Tercapai):
{
  "success": true,
  "message": "KHS berhasil disahkan dan nilai akhir skripsi telah dipublikasikan secara real-
time ke SIAKAD.",
  "data": {
    "thesis_project_id": "a1b2c3d4-1111-4222-8333-444455556666",
    "project_status": "COMPLETED_GRADED",
    "final_grade_summary": {
      "final_numeric_score": 87.50,
      "final_letter_grade": "A",
      "grade_established_at": "2027-03-10T13:00:00+07:00",
      "khs_published_at": "2027-03-10T14:30:00+07:00"
    },
    "kpi_final_metrics": {
      "k9_publication_working_days": 0.19,
      "k10_total_thesis_calendar_days": 118
    }
  }
}
```

### **3.6 Endpoint Dashboard Evaluasi Kontrak KPI K1–K10 (GET /api/v1/analytics/kpi-summary)** 

```
// RESPONSE 200 OK (Untuk Dashboard Kaprodi & Admin Prodi):
{
  "success": true,
  "period": "2026/2027-GANJIL",
  "kpi_metrics": [
    { "id": "K1", "name": "Waktu Penyelesaian Pengajuan Topik", "value": 1.8, "unit": "Hari
Kerja", "trend": "DOWN_GOOD", "pain_point": "P1" },
    { "id": "K2", "name": "Rata-rata Waktu Validasi Bimbingan", "value": 0.9, "unit": "Hari
Kerja", "trend": "DOWN_GOOD", "pain_point": "P2" },
    { "id": "K3", "name": "Tingkat Keberhasilan Pengajuan Topik Pertama", "value": 88.5,
"unit": "Persen", "trend": "UP_GOOD", "pain_point": "P1" },
    { "id": "K4", "name": "Waktu Tunggu Jadwal Seminar Proposal", "value": 3.2, "unit": "Hari
Kerja", "trend": "DOWN_GOOD", "pain_point": "P3" },
    { "id": "K5", "name": "Tingkat Persetujuan Revisi Proposal Validasi Pertama", "value":
82.0, "unit": "Persen", "trend": "UP_GOOD", "pain_point": "P4" },
    { "id": "K6", "name": "Rata-rata Jumlah Siklus Revisi Proposal", "value": 1.2, "unit":
"Siklus/Mhs", "trend": "DOWN_GOOD", "pain_point": "P4" },
    { "id": "K7", "name": "Waktu Tunggu Sidang Skripsi", "value": 3.5, "unit": "Hari Kerja",
"trend": "DOWN_GOOD", "pain_point": "P6" },
    { "id": "K8", "name": "Tingkat Persetujuan Revisi Sidang Validasi Pertama", "value": 86.0,
"unit": "Persen", "trend": "UP_GOOD", "pain_point": "P7" },
    { "id": "K9", "name": "Waktu Publikasi Nilai ke KHS", "value": 0.4, "unit": "Hari Kerja",
"trend": "DOWN_GOOD", "pain_point": "P8" },
    { "id": "K10", "name": "Total Waktu Penyelesaian Skripsi", "value": 134.0, "unit": "Hari
```

```
Kalender", "trend": "DOWN_GOOD", "pain_point": "P1-P8" }
  ]
}
```

## **4. Spesifikasi OpenAPI 3.0.3 (Swagger YAML Siap Impor)** 

Salin blok YAML di bawah ini ke dalam file bernama openapi.yaml di repositori proyek. File ini dapat langsung diimpor ke Postman, Swagger UI, atau diberikan kepada AI Coding Agent untuk men-generate kode Backend & Frontend secara otomatis. 

```
openapi: 3.0.3
info:
  title: Sistem Informasi Skripsi (SISRI) To-Be API — Kelompok 8 UTM
  version: 1.0.0
  description: >
    Spesifikasi Kontrak REST API SISRI To-Be terintegrasi SIAKAD, Parallel Gateway Auto-
Scheduling,
    Non-Interrupting Boundary Timer SLA, dan Engine Evaluasi Kontrak KPI (K1-K10).
servers:
  - url: http://localhost:8000/api/v1
    description: Local Development Server
components:
  securitySchemes:
    BearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  schemas:
    StandardResponse:
      type: object
      properties:
        success:
          type: boolean
        message:
          type: string
        data:
          type: object
    ValidationDecisionInput:
      type: object
      required: [status]
      properties:
        status:
          type: string
          enum: [APPROVED, REJECTED, NEEDS_REVISION]
        notes:
          type: string
    ScoreSubmissionInput:
      type: object
      required: [presentation_score, mastery_score, methodology_and_result_score,
writing_standard_score]
      properties:
        presentation_score:
          type: number
          minimum: 0
          maximum: 100
        mastery_score:
          type: number
          minimum: 0
          maximum: 100
        methodology_and_result_score:
          type: number
          minimum: 0
          maximum: 100
        writing_standard_score:
          type: number
          minimum: 0
```

```
          maximum: 100
security:
  - BearerAuth: []
paths:
  /siakad/eligibility:
    get:
      tags: [1. SIAKAD & Initiation]
      summary: Cek otomatis syarat >= 120 SKS, MK Wajib, status MBKM Riset, dan Dosen Wali
      responses:
        '200':
          description: Status kelayakan mahasiswa dari SIAKAD
  /topics/submit:
    post:
      tags: [2. Topic Submission (P1)]
      summary: Pengajuan topik skripsi, validasi format otomatis, & aktivasi TIMER-01 (3 Hari
Kerja)
      requestBody:
        required: true
        content:
          multipart/form-data:
            schema:
              type: object
              required: [entry_path, research_field_id, proposed_title,
proposed_supervisor_2_id, draft_proposal_file]
              properties:
                entry_path:
                  type: string
                  enum: [REGULER, MBKM_RISET]
                research_field_id:
                  type: string
                  format: uuid
                proposed_title:
                  type: string
                proposed_supervisor_2_id:
                  type: string
                  format: uuid
                consultation_date_with_advisor:
                  type: string
                  format: date
                draft_proposal_file:
                  type: string
                  format: binary
      responses:
        '201':
          description: Pengajuan berhasil dibuat (Rekam submitted_at K1 &
first_topic_submitted_at K10)
  /topics/{id}/validate:
    patch:
      tags: [2. Topic Submission (P1)]
      summary: Validasi topik oleh Dosen Pembimbing 1, Pembimbing 2, atau Kaprodi
      parameters:
        - in: path
          name: id
          required: true
          schema:
            type: string
            format: uuid
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ValidationDecisionInput'
      responses:
        '200':
          description: Status validasi diperbarui (Jika lengkap, rekam decided_at K1 & K3)
  /guidance-logs:
    post:
      tags: [3. Guidance Logs (P2)]
```

```
      summary: Input log bimbingan mahasiswa & aktivasi TIMER-02 (2 Hari Kerja)
      responses:
        '201':
          description: Log bimbingan tercatat (Rekam submitted_at K2)
  /guidance-logs/{id}/validate:
    patch:
      tags: [3. Guidance Logs (P2)]
      summary: Validasi log bimbingan oleh Dosen Pembimbing (Rekam first_decision_at K2)
      parameters:
        - in: path
          name: id
          required: true
          schema:
            type: string
            format: uuid
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ValidationDecisionInput'
      responses:
        '200':
          description: Keputusan pertama direkam permanen dan counter syarat Sempro diperbarui
  /events/sempro/register:
    post:
      tags: [4. Seminar Proposal (P3)]
      summary: Daftar Sempro & pecah Parallel Gateway (Verifikasi Sistem + Request Approval
Aktor)
      responses:
        '201':
          description: Pendaftaran Sempro berhasil dibuat
  /events/sempro/{id}/approve:
    patch:
      tags: [4. Seminar Proposal (P3)]
      summary: Persetujuan paralel Sempro (Memicu Parallel Join & Auto-Schedule
Jadwal/Ruang/Penguji)
      parameters:
        - in: path
          name: id
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Persetujuan tercatat (Jika Parallel Join selesai, rekam
ready_to_schedule_at K4)
  /revisions/{cycle_id}/validate:
    patch:
      tags: [5. Revision Cycles (P4 & P7)]
      summary: Validasi paket revisi Sempro/Sidang berbasis checklist rubrik standar
      parameters:
        - in: path
          name: cycle_id
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Hasil pemeriksaan paket revisi tercatat (Evaluasi K5, K6, K8)
  /events/defense/register:
    post:
      tags: [6. Thesis Defense (P6)]
      summary: Daftar Sidang Skripsi & pecah Parallel Gateway (Cek KRS SIAKAD + Approval Dospem
-> Kaprodi)
      responses:
        '201':
```

```
          description: Pendaftaran Sidang berhasil dibuat
  /events/defense/{id}/approve:
    patch:
      tags: [6. Thesis Defense (P6)]
      summary: Persetujuan Sidang (Jika Parallel Join selesai, rekam ready_to_schedule_at K7 &
Auto-Schedule)
      parameters:
        - in: path
          name: id
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Jadwal dan ruangan sidang otomatis dialokasikan
  /assessments/{event_id}/scores:
    post:
      tags: [7. Grading & KHS SIAKAD (P8)]
      summary: Input nilai komponen pembimbing/penguji & kalkulasi otomatis nilai akhir
(grade_established_at K9)
      parameters:
        - in: path
          name: event_id
          required: true
          schema:
            type: string
            format: uuid
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ScoreSubmissionInput'
      responses:
        '200':
          description: Nilai berhasil disimpan dan dikalkulasi otomatis
  /siakad/khs/{project_id}/sign-publish:
    post:
      tags: [7. Grading & KHS SIAKAD (P8)]
      summary: Pengesahan KHS oleh Kajur & publikasi nilai real-time ke KHS SIAKAD
(khs_published_at K9 & K10)
      parameters:
        - in: path
          name: project_id
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Proses skripsi selesai (End Event COMPLETED_GRADED)
  /analytics/kpi-summary:
    get:
      tags: [8. KPI Contract & SLA Engine]
      summary: Rekapitulasi metrik Kontrak KPI K1-K10 berbasis Hari Kerja & Hari Kalender
      responses:
        '200':
          description: Data evaluasi KPI K1-K10 berhasil dihitung
  /system/timers/trigger-check:
    post:
      tags: [8. KPI Contract & SLA Engine]
      summary: Eksekusi pengecekan Boundary Timer SLA (TIMER-01 s.d. TIMER-05) & pengiriman
reminder otomatis
      responses:
        '200':
          description: Seluruh SLA timer berhasil dievaluasi
```

