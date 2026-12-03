**SUPLEMEN TEKNIS TAHAP 4 (PELENGKAP KONTRAK API — AUDIT TAHAP 4)** 

# **PETA HALAMAN (SITEMAP), WIREFRAME & KONTRAK KOMPONEN UI SISTEM INFORMASI SKRIPSI (SISRI) TO-BE** 

Program Studi Teknik Informatika — Universitas Trunodjoyo Madura (Kelompok 8) 

|**Komponen Dokumen**|**Cakupan & Instruksi untuk Fullstack Developer / AI Agent**|
|---|---|
|**1. Peta Rute Halaman (Frontend Sitemap)**|20 rute URL spesifik (/mahasiswa/*, /dosen/*, /kaprodi/*,<br>/kajur/*, /admin/*) lengkap dengan Role Guard, State Guard, dan<br>pemetaan pemanggilan Endpoint API.|
|**2. Spesifikasi Komponen UI Kritis (UI Contract)**|6 komponen antarmuka khusus untuk memvisualisasikan fitur<br>BPMN To-Be (Stepper Status Skripsi, Badge Countdown SLA,<br>Progress Bar 4x Bimbingan, Tracker Parallel Gateway, Form<br>Checklist Rubrik Revisi, & Kartu KPI K1-K10).|
|**3. Aturan State Locking & Guard UI**|Matriks penguncian tombol (disabled/locked state) di sisi<br>Frontend berdasarkan project_status agar sinkron dengan validasi<br>State Machine di Backend.|
|**4. File OpenAPI 28 Endpoint Lengkap**|Dilengkapi file pendamping openapi_sisri_to_be-v2.yaml yang<br>memuat seluruh 28 endpoint REST API tanpa ada yang terlewat.|



## **1. Peta Rute Halaman Frontend (Sitemap & Route-to-API Binding)** 

Tabel di bawah ini adalah cetak biru navigasi aplikasi Frontend (Next.js / React / Vue / Blade). AI Coding Agent wajib membuat struktur halaman mengikuti rute URL berikut dan menghubungkan setiap halaman ke endpoint REST API yang sesuai: 

|**Rute URL Frontend**|**Peran (RBAC)**|**Komponen Utama yang Tampil**<br>**di Halaman**|**Binding Endpoint REST API**|
|---|---|---|---|
|**/login**|Publik|Form input NIM/NIP &<br>Password, pilihan Demo Quick-<br>Login (untuk pindah akun<br>Mahasiswa/Dosen/Kaprodi/Kaj<br>ur/Admin saat presentasi).|POST /api/v1/auth/login|
|**/mahasiswa/dashboard**|MAHASISWA|Horizontal Stepper Status<br>Skripsi (9 state), Banner<br>Peringatan Batas Penelitian 2<br>Semester (H-60/H-30/H-14), &<br>Ringkasan SKS SIAKAD.|GET /api/v1/siakad/eligibility<br>GET /api/v1/topics/submissions|
|**/mahasiswa/inisiasi-topik**|MAHASISWA|Pilihan tab Jalur Reguler vs<br>MBKM Riset, Card Status >=<br>120 SKS & Dosen Wali Otomatis<br>(Dospem 1), Dropdown Bidang<br>Minat & Calon Dospem 2<br>(dengan badge sisa kuota),<br>serta Upload PDF Proposal.|GET /api/v1/siakad/eligibility<br>GET<br>/api/v1/lecturers/availability<br>POST /api/v1/topics/submit|
|**/mahasiswa/bimbingan**|MAHASISWA|Progress Bar Syarat Sempro<br>(N/4 Log Disetujui), Tabel<br>Riwayat Bimbingan (status<br>PENDING/APPROVED/NEEDS_R<br>EVISION + Countdown SLA 2<br>Hari), & Modal Tambah Log<br>Bimbingan.|GET /api/v1/guidance-logs<br>POST /api/v1/guidance-logs|



|**Rute URL Frontend**|**Peran (RBAC)**|**Komponen Utama yang Tampil**<br>**di Halaman**|**Binding Endpoint REST API**|
|---|---|---|---|
|**/mahasiswa/sempro**|MAHASISWA|Tombol Daftar Sempro<br>(terkunci jika log APPROVED <<br>4), Live Tracker Parallel<br>Gateway (Cek Sistem +<br>Approval Dospem 1, Dospem 2,<br>Kaprodi), Card Jadwal &<br>Ruangan Otomatis, serta Hasil<br>Sempro.|POST<br>/api/v1/events/sempro/registe<br>r|
|**/mahasiswa/revisi-sempro**|MAHASISWA|Form Unggah Paket Revisi Satu<br>Pintu (PDF + Catatan<br>Perbaikan), Indikator Siklus Ke-<br>N (K6), & Tabel Status Checklist<br>Rubrik dari tiap Dosen Penguji.|POST<br>/api/v1/revisions/sempro/uplo<br>ad|
|**/mahasiswa/riset-monitoring**|MAHASISWA|Countdown Jeda Minimal 2<br>Bulan Pasca-Sempro,<br>Countdown Batas Maksimal 2<br>Semester (P5), Status Validasi<br>Hasil Riset Dospem 1 & 2, serta<br>Tombol Ganti Topik (jika status<br>EXPIRED_CHANGE_TOPIC).|POST<br>/api/v1/projects/{id}/change-<br>topic|
|**/mahasiswa/sidang**|MAHASISWA|Form Daftar Sidang & Upload<br>Naskah Final, Live Tracker<br>Parallel Gateway (Cek KRS<br>Skripsi SIAKAD + Approval<br>Berjenjang Dospem -> Kaprodi),<br>& Card Jadwal/Ruangan Sidang.|POST<br>/api/v1/events/defense/registe<br>r|
|**/mahasiswa/revisi-sidang**|MAHASISWA|Form Unggah Paket Revisi<br>Sidang Satu Pintu (tanpa<br>duplikasi pra-upload P7) &<br>Tabel Status Persetujuan Rubrik<br>Penguji.|POST<br>/api/v1/revisions/defense/uplo<br>ad|
|**/mahasiswa/khs-nilai**|MAHASISWA|Kartu Hasil Studi (KHS) Skripsi<br>Digital berisi rincian nilai akhir<br>angka, nilai huruf (A/B+/B/C),<br>status pengesahan Kajur, dan<br>timestamp publikasi SIAKAD.|GET /api/v1/siakad/eligibility|
|**/dosen/antrean-validasi**|DOSEN|Pusat Tugas Dosen (Action<br>Center) dibagi menjadi 4 Tab<br>dengan Badge Hitung Mundur<br>SLA Timer:<br>• Tab 1: Validasi Topik (SLA 3<br>Hari)<br>• Tab 2: Validasi Log Bimbingan<br>(SLA 2 Hari)<br>• Tab 3: Persetujuan Daftar<br>Sempro & Sidang<br>• Tab 4: Validasi Hasil Riset Pra-<br>Sidang|GET /api/v1/topics/submissions<br>PATCH<br>/api/v1/topics/{id}/validate<br>PATCH<br>/api/v1/guidance-logs/{id}/vali<br>date<br>PATCH<br>/api/v1/projects/{id}/validate-<br>research|
|**/dosen/jadwal-ujian**|DOSEN|Kalender jadwal<br>menguji/membimbing Sempro<br>& Sidang, Form Penetapan<br>Keputusan Berita Acara (Lulus /<br>Lulus Bersyarat / Tidak Lulus), &<br>Form Input Nilai Komponen (0-<br>100).|POST<br>/api/v1/events/sempro/{id}/res<br>ult<br>POST<br>/api/v1/events/defense/{id}/re<br>sult<br>POST<br>/api/v1/assessments/{event_id|



|**Rute URL Frontend**|**Peran (RBAC)**|**Komponen Utama yang Tampil**<br>**di Halaman**|**Binding Endpoint REST API**|
|---|---|---|---|
||||}/scores|
|**/dosen/validasi-revisi**|DOSEN (Penguji)|Antrean paket revisi Sempro &<br>Sidang (SLA 3 Hari Kerja)<br>dilengkapi PDF Viewer dan<br>Modal Form Checklist Rubrik<br>Revisi Standar.|PATCH<br>/api/v1/revisions/{cycle_id}/val<br>idate<br>PATCH<br>/api/v1/revisions/defense/{cycl<br>e_id}/validate|
|**/kaprodi/persetujuan**|KAPRODI|Tabel antrean pengajuan topik<br>dan pendaftaran<br>Sempro/Sidang yang<br>membutuhkan persetujuan<br>Kaprodi (pemicu Parallel Join &<br>Auto-Schedule).|PATCH<br>/api/v1/topics/{id}/validate<br>PATCH<br>/api/v1/events/sempro/{id}/ap<br>prove<br>PATCH<br>/api/v1/events/defense/{id}/ap<br>prove|
|**/kaprodi/dashboard-kpi**|KAPRODI, ADMIN_PRODI|Dashboard Eksekutif Kontrak<br>KPI (K1 s.d. K10): 10 Kartu<br>Metrik (Hari Kerja, %, Siklus,<br>Hari Kalender), Grafik<br>Perbandingan As-Is vs To-Be, &<br>Tabel Monitoring SLA.|GET /api/v1/analytics/kpi-<br>summary|
|**/kajur/pengesahan-khs**|KAJUR|Daftar mahasiswa yang nilainya<br>telah terkalkulasi otomatis<br>(grade_established_at) beserta<br>tombol Pengesahan Digital PIN<br>untuk push real-time ke KHS<br>SIAKAD.|POST<br>/api/v1/siakad/khs/{project_id}<br>/sign-publish|
|**/admin/manajemen-jadwal**|ADMIN_PRODI, KAPRODI|Tabel jadwal Sempro/Sidang<br>teralokasi otomatis beserta<br>fitur Modal Ganti Dosen<br>Penguji Darurat Hari-H (tanpa<br>membatalkan jadwal).|PATCH<br>/api/v1/events/{id}/replace-<br>examiner|
|**/admin/master-kalender-timer**|ADMIN_PRODI|CRUD Ruangan, Kuota Dosen,<br>Kalender Hari Kerja/Libur<br>(working_calendar), serta Panel<br>Tombol Simulasi Pemicu SLA<br>Timer (untuk demo penguji).|GET /api/v1/master/working-<br>calendar<br>POST /api/v1/master/working-<br>calendar<br>POST<br>/api/v1/system/timers/trigger-<br>check|



## **2. Spesifikasi 6 Komponen UI Kritis (Wireframe & Komponen Khusus)** 

Agar solusi perbaikan proses bisnis (To-Be) terlihat jelas secara visual saat aplikasi dijalankan, Frontend Developer atau AI Agent wajib membangun 6 komponen antarmuka spesifik berikut: 

### **2.1 Komponen 1: SLA Countdown Badge (<SlaTimerBadge />)** 

- **Lokasi Tampil:** Di setiap baris tabel antrean Dosen/Kaprodi dan riwayat pengajuan Mahasiswa (Topik, Log Bimbingan, Revisi). 

- **Input Props:** submittedAt (ISO String), slaDeadlineAt (ISO String), status ('PENDING' | 'APPROVED' | 'REJECTED'). 

- **Aturan Visual:** • Jika status != 'PENDING': Tampilkan badge abu-abu/hijau 'Selesai dalam X.X Hari Kerja'. • Jika status == 'PENDING' dan sisa waktu > 24 jam kerja: Badge Biru/Hijau 'Sisa SLA: 2 Hari 4 Jam Kerja'. 

   - Jika sisa waktu <= 24 jam kerja: Badge Kuning/Oranye berkedip 'Segera Berakhir: 6 Jam Kerja'. 

• Jika NOW() > slaDeadlineAt: Badge Merah 'Melewati SLA (+1 Hari Kerja) — Reminder Terkirim (NonInterrupting)'. 

### **2.2 Komponen 2: Parallel Gateway Live Tracker (<ParallelApprovalTracker />)** 

- **Lokasi Tampil:** Halaman Pendaftaran Sempro (/mahasiswa/sempro) dan Pendaftaran Sidang (/mahasiswa/sidang). 

- **Tujuan Visual:** Memvisualisasikan eksekusi Parallel Gateway (+) pada BPMN secara transparan kepada mahasiswa. 

`+-----------------------------------------------------------------------------------+ | STATUS PENDAFTARAN SIDANG SKRIPSI (PARALLEL GATEWAY TRACKER)                      | +-----------------------------------------+-----------------------------------------+ | CABANG PARALEL 1: VERIFIKASI SISTEM     | CABANG PARALEL 2: PERSETUJUAN AKTOR     | | [v] Cek Jeda Minimal 2 Bulan : LULUS    | [v] Dosen Pembimbing 1 : DISETUJUI      | | [v] Cek Validasi Riset Dospem: LULUS    | [v] Dosen Pembimbing 2 : DISETUJUI      | | [v] Cek KRS Skripsi SIAKAD   : AKTIF    | [` ⏳ `] Koordinator Prodi  : MENUNGGU...    | +-----------------------------------------+-----------------------------------------+ | STATUS PARALLEL JOIN (+): Menunggu 1 persetujuan lagi untuk Auto-Scheduling Ruang | +-----------------------------------------------------------------------------------+` 

### **2.3 Komponen 3: Modal Checklist Rubrik Revisi Standar (<RevisionRubricModal />)** 

- **Lokasi Tampil:** Halaman Validasi Revisi Dosen Penguji (/dosen/validasi-revisi). 

- **Tujuan Visual:** Menghilangkan subjektivitas revisi (Pain Point P4 & P7) dan meningkatkan KPI K5 & K8. 

- **Elemen Form:** Menampilkan 4 checkbox wajib (Kesesuaian Rumusan Masalah, Kelengkapan Metodologi/Dataset, Tata Tulis & Sitasi Jurnal, serta Perbaikan Sesuai Berita Acara). Tombol 'Setujui Revisi (ACC)' hanya aktif (enabled) apabila ke-4 kriteria dicentang. Jika ada yang belum sesuai, dosen menekan tombol 'Kembalikan untuk Perbaikan' yang mewajibkan pengisian kolom catatan bagian yang masih kurang. 

### **2.4 Komponen 4: Progress Tracker 4x Bimbingan & Lock Guard (<GuidanceQuotaCard />)** 

- **Lokasi Tampil:** Bagian atas halaman Log Bimbingan (/mahasiswa/bimbingan) dan Sempro (/mahasiswa/sempro). 

- **Aturan Visual:** Menampilkan bar progres 'Log Bimbingan Disetujui: X dari minimal 4 sesi'. Selama X < 4, tombol 'Daftar Seminar Proposal' berwarna abu-abu (disabled) dengan tooltip: 'Anda membutuhkan minimal (4 - X) log bimbingan berstatus APPROVED lagi untuk membuka pendaftaran Sempro'. 

### **2.5 Komponen 5: Banner Kontrol Penelitian 2 Semester (<ResearchDeadlineBanner />)** 

- **Lokasi Tampil:** Dashboard Mahasiswa ketika project_status == 'RESEARCH_IN_PROGRESS' atau 'EXPIRED_CHANGE_TOPIC'. 

- **Aturan Visual:** Menampilkan tanggal mulai riset, tanggal minimal boleh daftar sidang (jeda 2 bulan), dan hitung mundur batas maksimal 2 semester. Jika status berubah menjadi EXPIRED_CHANGE_TOPIC, tampilkan modal merah permanen dengan tombol 'Batalkan Topik Lama & Ajukan Topik Baru'. 

### **2.6 Komponen 6: Grid 10 Kartu Kontrak KPI (<KpiContractDashboard />)** 

- **Lokasi Tampil:** Halaman Dashboard Kaprodi & Admin Prodi (/kaprodi/dashboard-kpi). 

- **Aturan Visual:** Menampilkan 10 kartu KPI (K1 s.d. K10) dalam grid 2x5. Setiap kartu wajib memuat: Kode & Nama KPI, Nilai Saat Ini, Satuan Resmi (Hari Kerja / Persen % / Siklus per Mhs / Hari Kalender), Badge arah tren perbaikan (Panah Turun Hijau untuk waktu/siklus, Panah Naik Hijau untuk persentase kelulusan validasi pertama), dan tag Pain Point terkait (P1–P8). 

## **3. Matriks Penguncian Halaman & Tombol UI Berdasarkan Status Skripsi** 

Tabel ini memastikan Frontend tidak menampilkan tombol aksi yang melanggar urutan State Machine: 

|**project_status Saat Ini**|**Menu/Tombol yang Terbuka (Enabled)**|**Menu/Tombol yang Terkunci (Disabled /**<br>**Hidden)**|
|---|---|---|
|**BELUM_ADA_PROYEK**|Form Inisiasi & Pengajuan Topik (jika SKS<br>SIAKAD >= 120 atau MBKM Riset valid).|Log Bimbingan, Daftar Sempro, Revisi,<br>Daftar Sidang.|
|**TOPIC_SUBMISSION**|Lihat Status Validasi Topik; Unggah Ulang<br>Topik Baru (hanya jika<br>final_decision_status == REJECTED).|Submit Topik Ganda (saat masih PENDING),<br>Log Bimbingan, Daftar Sempro.|
|**GUIDANCE_PROPOSAL**|Tambah Log Bimbingan; Daftar Sempro<br>(terbuka otomatis hanya saat jumlah log<br>APPROVED >= 4).|Inisiasi Topik Baru, Daftar Sidang, Unggah<br>Revisi.|
|**SEMPRO_REGISTERED**|Lihat Live Tracker Parallel Gateway, Lihat<br>Jadwal & Ruangan Sempro.|Daftar Sempro Ulang (kecuali hasil Sempro<br>= TIDAK_LULUS).|
|**SEMPRO_REVISION**|Unggah Paket Revisi Sempro Satu Pintu<br>(aktif saat tidak ada siklus berstatus<br>PENDING).|Daftar Sidang, Validasi Hasil Riset.|
|**RESEARCH_IN_PROGRESS**|Tambah Log Bimbingan Riset; Tombol<br>Daftar Sidang (aktif hanya jika Dospem 1 &<br>2 sudah validasi riset DAN hari ini >=<br>min_defense_eligible_date).|Unggah Revisi Sempro.|
|**DEFENSE_REGISTERED**|Lihat Live Tracker Parallel Gateway Sidang<br>(KRS SIAKAD + Approval), Lihat Jadwal &<br>Ruang Sidang.|Daftar Sidang Ganda.|
|**DEFENSE_REVISION**|Unggah Paket Revisi Sidang Satu Pintu.|Cetak KHS Final (sebelum disahkan Kajur).|
|**COMPLETED_GRADED**|Lihat & Unduh KHS Nilai Akhir Skripsi<br>(Mode Read-Only Arsip).|Seluruh form input/ubah data dikunci<br>permanen.|
|**EXPIRED_CHANGE_TOPIC**|Hanya Tombol 'Batalkan Topik<br>Kedaluwarsa & Mulai Pengajuan Topik<br>Baru'.|Log Bimbingan, Daftar Sempro, Daftar<br>Sidang dikunci total.|



