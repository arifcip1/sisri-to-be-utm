**SUPLEMEN TEKNIS TAHAP 1 (PELENGKAP PRD — AUDIT TAHAP 1)** 

# **MATRIKS PERMISSION RBAC DETAIL, USER STORIES (GHERKIN)** 

# **& SPESIFIKASI TEKNIS PENCATATAN KPI (K1–K10)** 

Sistem Informasi Skripsi (SISRI) To-Be — Program Studi Teknik Informatika — Kelompok 8 UTM 

|**Komponen Dokumen**|**Keterangan & Kegunaan bagi Fullstack Developer / AI Agent**|
|---|---|
|**Bagian 1: Matriks CRUD & Permission RBAC Detail**|Memetakan izin spesifik (Create, Read, Update, Validate/Approve,<br>Execute) per modul untuk 8 peran aktor beserta aturan Dynamic<br>Contextual Role Middleware (satu akun dosen bisa menjadi<br>Dospem 1, Dospem 2, atau Penguji).|
|**Bagian 2: User Stories & Acceptance Criteria (Gherkin)**|22 User Stories lengkap dengan kriteria pengujian Given-When-<br>Then (Positive & Negative/Guard Scenarios) yang langsung siap<br>diubah menjadi kode validasi & automated testing oleh AI Coding<br>Agent.|
|**Bagian 3: Spesifikasi Teknis Pencatatan KPI (K1–K10)**|Mendefinisikan Event Trigger, aturan Immutability (Write-Once<br>Timestamp), algoritma kalkulasi Hari Kerja vs Hari Kalender,<br>penanganan Edge Cases, serta Query SQL Analitik siap pakai.|



## **1. Matriks Hak Akses (RBAC) & Izin Operasi Detail per Modul** 

Pada sistem SISRI To-Be, otorisasi dibagi menjadi dua lapis: (1) Global Role pada tabel users (MAHASISWA, DOSEN, KAPRODI, KAJUR, ADMIN_PRODI, SYSTEM_WORKER), dan (2) Contextual Project Role untuk akun DOSEN yang dievaluasi berdasarkan relasi mahasiswa yang sedang diakses (apakah dosen tersebut bertindak sebagai supervisor_1, supervisor_2, atau examiner pada skripsi terkait). 

### **1.1 Tabel Matriks Izin Operasi (CRUD + Approve/Validate) per Fitur** 

Keterangan Kode Izin: C = Create/Submit | R = Read (Own/Assigned) | RA = Read All Prodi | U = Update | V = Validate/Approve | X = Execute Automated Task | - = Tidak Ada Akses. 

|**Modul /**<br>**Resource**<br>**Fitur**|**MHS**|**DOSPEM 1**<br>**(Wali)**|**DOSPEM 2**|**PENGUJI**|**KAPRODI**|**KAJUR**|**ADMIN**<br>**PRODI**|**SYSTEM**<br>**WORKER**|
|---|---|---|---|---|---|---|---|---|
|**1. Cek**<br>**Prasyarat**<br>**120 SKS &**<br>**MK Wajib**<br>**SIAKAD**|R|R|-|-|RA|-|RA|R, X|
|**2. Direktori**<br>**Kuota &**<br>**Bidang**<br>**Minat**<br>**Dosen**|R|R|R|R|RA, U|-|RA, C, U|-|
|**3. Inisiasi &**<br>**Pengajuan**<br>**Topik**<br>**Skripsi (P1)**|C, R|R, V|R, V|-|RA, V|-|RA|X (Format)|
|**4. Log**<br>**Bimbingan**<br>**& Draf**<br>**Progres (P2)**|C, R, U*|R, V|R, V|-|RA|-|RA|X (Counter)|



|**Modul /**<br>**Resource**<br>**Fitur**|**MHS**|**DOSPEM 1**<br>**(Wali)**|**DOSPEM 2**|**PENGUJI**|**KAPRODI**|**KAJUR**|**ADMIN**<br>**PRODI**|**SYSTEM**<br>**WORKER**|
|---|---|---|---|---|---|---|---|---|
|**5.**<br>**Pendaftaran**<br>**Seminar**<br>**Proposal**<br>**(P3)**|C, R|R, V|R, V|R|RA, V|-|RA|X (Fork/Join)|
|**6. Alokasi**<br>**Jadwal,**<br>**Ruang &**<br>**Penguji**<br>**Sempro**|R|R|R|R|RA, U|-|RA, U|C, X (Auto)|
|**7. Ganti**<br>**Dosen**<br>**Penguji**<br>**Darurat**<br>**Hari-H**|R|R|R|R|RA, V, U|-|RA, U|-|
|**8.**<br>**Penetapan**<br>**Hasil**<br>**Keputusan**<br>**Sempro**|R|R|R|R, V|RA|-|RA|X|
|**9. Unggah &**<br>**Validasi**<br>**Rubrik**<br>**Revisi**<br>**Sempro (P4)**|C, R|R|R|R, V|RA|-|RA|X (Siklus)|
|**10. Kontrol**<br>**Penelitian 2**<br>**Semester &**<br>**Validasi**<br>**Riset (P5)**|R|R, V|R, V|-|RA|-|RA|X (Timer P5)|
|**11.**<br>**Pembatalan**<br>**& Ganti**<br>**Topik**<br>**Kedaluwars**<br>**a**|C, R|R|R|-|RA|-|RA|X (Expire)|
|**12.**<br>**Pendaftaran**<br>**Sidang**<br>**Skripsi**<br>**Paralel (P6)**|C, R|R, V|R, V|R|RA, V|-|RA|X (Cek KRS)|
|**13. Alokasi**<br>**Jadwal &**<br>**Ruang**<br>**Sidang**<br>**Otomatis**|R|R|R|R|RA, U|-|RA, U|C, X (Auto)|
|**14.**<br>**Penetapan**<br>**Hasil**<br>**Keputusan**<br>**Sidang &**<br>**Sidang**<br>**Ulang**|R|R|R|R, V|RA|-|RA|X<br>(Reschedule<br>)|



|**Modul /**<br>**Resource**<br>**Fitur**|**MHS**|**DOSPEM 1**<br>**(Wali)**|**DOSPEM 2**|**PENGUJI**|**KAPRODI**|**KAJUR**|**ADMIN**<br>**PRODI**|**SYSTEM**<br>**WORKER**|
|---|---|---|---|---|---|---|---|---|
|**15. Unggah**<br>**& Validasi**<br>**Rubrik**<br>**Revisi**<br>**Sidang (P7)**|C, R|R|R|R, V|RA|-|RA|X (Siklus)|
|**16. Input**<br>**Nilai**<br>**Komponen**<br>**& Kalkulasi**<br>**Akhir (P8)**|R*|C, R|C, R|C, R|RA|RA|RA|X (Hitung)|
|**17.**<br>**Pengesahan**<br>**Digital &**<br>**Publikasi**<br>**Nilai KHS**<br>**SIAKAD**|R|R|R|-|RA|RA, V|RA|X (Push KHS)|
|**18. Eksekusi**<br>**Boundary**<br>**Timer SLA &**<br>**Reminder**|R|R|R|R|RA|-|RA, X|C, X (Cron)|
|**19.**<br>**Dashboard**<br>**Evaluasi**<br>**Kontrak KPI**<br>**(K1–K10)**|-|-|-|-|RA|RA|RA|X<br>(Agregator)|
|**20.**<br>**Manajemen**<br>**Master**<br>**Ruangan &**<br>**Kalender**<br>**Kerja**|R|R|R|R|RA|-|C, RA, U|R|



### **1.2 Spesifikasi Middleware Otorisasi Kontekstual (Panduan untuk AI Agent)** 

- **Aturan 1 — Isolasi Data Mahasiswa (Row-Level Security):** Akun ber-role MAHASISWA hanya diizinkan membaca (GET) atau memodifikasi (POST/PATCH) baris data pada tabel thesis_projects, topic_submissions, guidance_logs, academic_events, dan revision_cycles yang memiliki student_id == req.user.id. 

- **Aturan 2 — Dynamic Lecturer Role Resolution:** Ketika pengguna ber-role DOSEN memanggil endpoint validasi, Middleware Backend wajib memeriksa relasi ke tabel thesis_projects atau event_examiners: 

   - Endpoint Validasi Topik / Log Bimbingan / Persetujuan Sempro & Sidang: Hanya mengizinkan dosen jika req.user.id == thesis_projects.supervisor_1_id ATAU req.user.id == thesis_projects.supervisor_2_id (atau proposed_supervisor_2_id). 

- Endpoint Keputusan Sempro/Sidang & Validasi Rubrik Revisi: Hanya mengizinkan dosen jika terdaftar aktif di tabel event_examiners untuk academic_event_id terkait dengan attendance_status != 'ABSENT_REPLACED'. 

- **Aturan 3 — Urutan Persetujuan Berjenjang vs Paralel:** Pada pendaftaran Sidang Skripsi (FR-7.1), endpoint persetujuan Kaprodi (PATCH /api/v1/events/defense/{id}/approve) wajib menolak request (HTTP 422) apabila sup1_approval_status atau sup2_approval_status masih bernilai PENDING. 

## **2. Daftar Lengkap User Stories & Acceptance Criteria (US-01 s.d. US-22)** 

Setiap User Story dilengkapi dengan Acceptance Criteria berformat Gherkin (Given / When / Then) yang mencakup skenario positif dan skenario negatif (penolakan/guard condition) agar Fullstack Developer dan AI Agent dapat langsung mengonversinya menjadi kode validasi Frontend/Backend dan Unit/Integration Test. 

|**ID & Modul**|**User Story (Sebagai... Saya ingin... Agar...)**|**Acceptance Criteria (Format Gherkin:**<br>**Given — When — Then)**|
|---|---|---|
|**US-01**<br>**Inisiasi Reguler**<br>**(Start Event 1)**|Sebagai Mahasiswa Reguler, saya ingin<br>sistem mengecek otomatis capaian 120<br>SKS, kelulusan MK wajib, dan menarik<br>Dosen Wali saya dari SIAKAD agar saya<br>dapat langsung memulai pengajuan topik<br>tanpa verifikasi manual.|• GIVEN mahasiswa login dan membuka<br>menu Inisiasi Skripsi jalur REGULER<br>• WHEN sistem membaca<br>siakad_student_records mahasiswa terkait<br>• THEN jika total_sks_completed >= 120<br>DAN mandatory_courses_passed = true,<br>form pengajuan topik terbuka dan kolom<br>Dosen Pembimbing 1 otomatis terisi dari<br>academic_advisor_id<br>• AND jika SKS < 120 atau MK wajib belum<br>lulus, form terkunci dengan kode error<br>SKS_OR_MK_NOT_ELIGIBLE.|
|**US-02**<br>**Inisiasi MBKM**<br>**(Start Event 2)**|Sebagai Mahasiswa peserta MBKM Riset,<br>saya ingin mengonversi hasil riset MBKM<br>saya menjadi proposal skripsi agar saya<br>dapat langsung masuk ke alur pengajuan<br>topik.|• GIVEN mahasiswa memiliki<br>is_mbkm_research_completed = true di<br>SIAKAD<br>• WHEN mahasiswa memilih jalur inisiasi<br>MBKM_RISET<br>• THEN sistem menampilkan pratinjau<br>judul & laporan riset MBKM serta<br>membuka form pemilihan Pembimbing 2<br>dan unggah berkas konversi.|
|**US-03**<br>**Direktori Kuota**<br>**Pembimbing 2**<br>**(Solusi P1)**|Sebagai Mahasiswa, saya ingin melihat<br>daftar dosen berdasarkan bidang keahlian<br>(IoT, RPL, KBJ, ML) beserta sisa kuota<br>bimbingannya agar saya tidak mengajukan<br>dosen yang kuotanya sudah penuh.|• GIVEN mahasiswa memilih bidang minat<br>skripsi pada form pengajuan<br>• WHEN sistem memuat daftar calon<br>Dosen Pembimbing 2<br>• THEN sistem menampilkan dosen pada<br>bidang tersebut beserta angka sisa<br>supervision_quota<br>• AND dosen dengan sisa kuota = 0<br>ditandai 'Penuh' dan tidak dapat dipilih.|
|**US-04**<br>**Pengajuan Topik**<br>**& Cek Format**<br>**(P1 | K1, K3, K10)**|Sebagai Mahasiswa, saya ingin<br>mengunggah draf proposal yang langsung<br>diperiksa kelengkapan formatnya secara<br>otomatis oleh sistem agar pengajuan saya<br>tidak ditolak hanya karena kesalahan<br>administratif.|• GIVEN mahasiswa mengisi judul, tanggal<br>konsultasi Dosen Wali, calon Dospem 2,<br>dan memilih file PDF <= 15 MB<br>• WHEN mahasiswa menekan tombol<br>Submit Pengajuan Topik<br>• THEN Service Task memvalidasi berkas<br>(is_auto_format_valid = true), membuat<br>baris topic_submissions (siklus 1), mengisi<br>first_topic_submitted_at (K10),<br>submitted_at (K1), dan sla_deadline_at (+3<br>hari kerja)<br>• AND jika file bukan PDF atau > 15 MB,<br>sistem menolak unggahan dengan error<br>INVALID_FILE_FORMAT.|
|**US-05**<br>**Validasi Topik**<br>**& Siklus Ulang**<br>**(P1 | K1, K3)**|Sebagai Dosen Pembimbing (1 & 2) dan<br>Kaprodi, saya ingin menyetujui atau<br>menolak pengajuan topik mahasiswa<br>beserta catatan alasan agar keputusan<br>tercatat transparan dan durasi K1 serta<br>rasio K3 terhitung otomatis.|• GIVEN pengajuan topik berstatus<br>PENDING<br>• WHEN Dospem 1, Dospem 2, dan Kaprodi<br>seluruhnya memberikan status APPROVED<br>• THEN final_decision_status menjadi<br>APPROVED, kolom decided_at terisi NOW()<br>(akhir K1), dan project_status berubah|



|**ID & Modul**|**User Story (Sebagai... Saya ingin... Agar...)**|**Acceptance Criteria (Format Gherkin:**<br>**Given — When — Then)**|
|---|---|---|
|||menjadi GUIDANCE_PROPOSAL<br>• AND jika salah satu memilih REJECTED,<br>final_decision_status langsung menjadi<br>REJECTED, decided_at terisi NOW(), dan<br>ketika mahasiswa mengajukan ulang,<br>sistem membuat baris baru dengan<br>submission_cycle_number + 1.|
|**US-06**<br>**Input Log**<br>**Bimbingan**<br>**(P2 | K2)**|Sebagai Mahasiswa, saya ingin mencatat<br>hasil bimbingan dan mengunggah file<br>progres di SISRI agar seluruh riwayat<br>bimbingan terdokumentasi dan dihitung<br>otomatis sebagai syarat Sempro.|• GIVEN mahasiswa berstatus<br>GUIDANCE_PROPOSAL atau<br>RESEARCH_IN_PROGRESS<br>• WHEN mahasiswa mengirim form log<br>bimbingan (tanggal, metode, ringkasan, file<br>draf)<br>• THEN sistem menyimpan log dengan<br>status PENDING, mengisi submitted_at<br>(awal K2), dan mengatur sla_deadline_at =<br>submitted_at + 2 hari kerja.|
|**US-07**<br>**Validasi Log &**<br>**Kunci K2**<br>**(P2 | K2)**|Sebagai Dosen Pembimbing, saya ingin<br>memvalidasi log bimbingan mahasiswa<br>(Setuju / Perlu Revisi) agar progres<br>mahasiswa terverifikasi dan waktu respons<br>pertama saya tercatat akurat.|• GIVEN terdapat log bimbingan berstatus<br>PENDING untuk dosen terkait<br>• WHEN dosen memilih APPROVED atau<br>NEEDS_REVISION untuk pertama kalinya<br>• THEN sistem mengunci kolom<br>first_decision_at = NOW() secara<br>permanen (write-once untuk KPI K2) dan<br>menonaktifkan SLA reminder log tersebut<br>• AND jika statusnya APPROVED pada fase<br>PRE_SEMPRO, penghitung syarat Sempro<br>bertambah +1.|
|**US-08**<br>**Daftar Sempro**<br>**& Guard 4 Log**<br>**(P3 | K4)**|Sebagai Mahasiswa, saya ingin mendaftar<br>Seminar Proposal segera setelah memiliki<br>minimal 4 log bimbingan disetujui agar<br>proses verifikasi berkas dan persetujuan<br>dosen berjalan paralel.|• GIVEN mahasiswa berada pada status<br>GUIDANCE_PROPOSAL<br>• WHEN mahasiswa klik Daftar Sempro dan<br>jumlah log APPROVED >= 4<br>• THEN sistem mengubah status ke<br>SEMPRO_REGISTERED dan memecah<br>Parallel Gateway (+): (1) Service Task<br>otomatis memverifikasi berkas syarat, (2)<br>Notifikasi persetujuan dikirim ke Dospem 1,<br>Dospem 2, dan Kaprodi<br>• AND jika jumlah log APPROVED < 4,<br>sistem memblokir pendaftaran dengan<br>error MIN_GUIDANCE_NOT_MET.|
|**US-09**<br>**Parallel Join &**<br>**Auto-Schedule**<br>**Sempro (P3 | K4)**|Sebagai Sistem Otomatis SISRI, saya ingin<br>langsung mengalokasikan ruangan, jadwal,<br>dan dosen penguji begitu seluruh cabang<br>paralel pendaftaran Sempro terpenuhi agar<br>tidak ada waktu tunggu penjadwalan<br>manual.|• GIVEN verifikasi berkas sistem bernilai<br>true DAN Dospem 1, Dospem 2, serta<br>Kaprodi telah memilih APPROVED<br>• WHEN persetujuan terakhir disimpan<br>(Parallel Join + tercapai)<br>• THEN dalam satu transaksi database,<br>sistem mengisi ready_to_schedule_at =<br>NOW() (awal K4), mencari slot rooms dan<br>dosen penguji yang tidak bentrok, serta<br>menerbitkan jadwal Sempro otomatis.|
|**US-10**<br>**Ganti Penguji**<br>**Darurat & Hasil**<br>**Sempro (P3 | K4)**|Sebagai Admin Prodi/Kaprodi dan Dosen<br>Penguji, saya ingin dapat mengganti<br>penguji yang berhalangan hadir pada hari-<br>H dan menetapkan keputusan hasil Sempro<br>agar seminar tidak batal dan status<br>mahasiswa berlanjut.|• GIVEN jadwal Sempro berlangsung hari<br>ini<br>• WHEN seorang penguji berhalangan<br>hadir, Admin/Kaprodi dapat menunjuk<br>penguji pengganti (attendance_status =<br>ABSENT_REPLACED)|



|**ID & Modul**|**User Story (Sebagai... Saya ingin... Agar...)**|**Acceptance Criteria (Format Gherkin:**<br>**Given — When — Then)**|
|---|---|---|
|||• AND ketika seminar selesai, penguji<br>memilih hasil (LULUS_TANPA_REVISI,<br>LULUS_BERSYARAT_REVISI, atau<br>TIDAK_LULUS), sistem mencatat<br>actual_executed_at = NOW() (akhir K4) dan<br>memperbarui project_status.|
|**US-11**<br>**Unggah Paket**<br>**Revisi Sempro**<br>**(P4 | K5, K6)**|Sebagai Mahasiswa yang lulus bersyarat,<br>saya ingin mengunggah perbaikan proposal<br>dalam satu pintu agar seluruh dosen<br>penguji dapat memeriksa dokumen yang<br>sama secara terukur.|• GIVEN hasil Sempro adalah<br>LULUS_BERSYARAT_REVISI<br>• WHEN mahasiswa mengunggah file PDF<br>revisi dan ringkasan perbaikan<br>• THEN sistem membuat record<br>revision_cycles (revision_stage = SEMPRO,<br>cycle_number = 1 untuk unggahan<br>pertama, atau N+1 jika siklus sebelumnya<br>ditolak) dan mengaktifkan SLA Timer 3 hari<br>kerja.|
|**US-12**<br>**Validasi Rubrik**<br>**Revisi Sempro**<br>**(P4 | K5, K6)**|Sebagai Dosen Penguji, saya ingin<br>memeriksa revisi proposal menggunakan<br>checklist rubrik standar agar kriteria<br>kelulusan revisi objektif dan seragam antar<br>penguji.|• GIVEN paket revisi Sempro berstatus<br>PENDING_VALIDATION<br>• WHEN seluruh penguji mengisi checklist<br>rubrik dan memilih APPROVED<br>• THEN siklus ditutup sebagai<br>APPROVED_COMPLETE,<br>cycle_completed_at terisi, project_status<br>beralih ke RESEARCH_IN_PROGRESS, serta<br>sistem mengunci<br>min_defense_eligible_date (+2 bulan) dan<br>max_research_deadline_at (+2 semester)<br>• AND jika ada satu saja penguji memilih<br>RETURNED_FOR_REVISION, siklus ditutup<br>sebagai REJECTED_NEEDS_REWORK dan<br>mahasiswa wajib unggah siklus baru<br>(cycle_number + 1).|
|**US-13**<br>**Kontrol Batas**<br>**2 Semester**<br>**(P5 | K10)**|Sebagai Sistem Otomatis SISRI, saya ingin<br>memantau batas waktu penelitian 2<br>semester, mengirim peringatan dini, dan<br>membatalkan topik yang kedaluwarsa agar<br>mahasiswa tidak terjebak tanpa kepastian.|• GIVEN mahasiswa berstatus<br>RESEARCH_IN_PROGRESS<br>• WHEN Cron Job harian mendeteksi sisa<br>waktu menuju max_research_deadline_at<br>adalah H-60, H-30, atau H-14<br>• THEN sistem mengirim notifikasi<br>peringatan dini ke mahasiswa &<br>pembimbing<br>• AND jika NOW() ><br>max_research_deadline_at, sistem<br>mengubah project_status menjadi<br>EXPIRED_CHANGE_TOPIC dan mewajibkan<br>mahasiswa mengganti topik dari awal<br>(tanpa mereset first_topic_submitted_at).|
|**US-14**<br>**Validasi Riset**<br>**Pra-Sidang**<br>**(P5)**|Sebagai Dosen Pembimbing 1 dan 2, saya<br>ingin memvalidasi kelayakan hasil<br>penelitian mahasiswa di sistem agar<br>mahasiswa yang mendaftar sidang benar-<br>benar telah menyelesaikan risetnya.|• GIVEN mahasiswa berada pada status<br>RESEARCH_IN_PROGRESS<br>• WHEN Pembimbing 1 dan Pembimbing 2<br>menekan tombol Validasi Hasil Penelitian<br>• THEN kolom<br>research_validated_by_sup1_at dan<br>sup2_at terisi, membuka salah satu syarat<br>utama pendaftaran Sidang Skripsi.|
|**US-15**<br>**Daftar Sidang &**<br>**Cek KRS Paralel**|Sebagai Mahasiswa, saya ingin mendaftar<br>Sidang Skripsi dengan pengecekan KRS<br>SIAKAD otomatis yang berjalan paralel|• GIVEN hasil riset telah divalidasi Dospem<br>1 & 2 DAN tanggal hari ini >=<br>min_defense_eligible_date (minimal 2|



|**ID & Modul**|**User Story (Sebagai... Saya ingin... Agar...)**|**Acceptance Criteria (Format Gherkin:**<br>**Given — When — Then)**|
|---|---|---|
|**(P6 | K7)**|bersama persetujuan dosen agar proses<br>pendaftaran sidang cepat dan bebas berkas<br>fisik.|bulan pasca-Sempro)<br>• WHEN mahasiswa mengunggah Naskah<br>Skripsi Final dan klik Daftar Sidang<br>• THEN Parallel Gateway (+) langsung<br>mengeksekusi: (1) Service Task Cek<br>Otomatis is_thesis_krs_taken = true di<br>SIAKAD, dan (2) Mengirim request<br>persetujuan ke Dosen Pembimbing<br>• AND jika belum 2 bulan pasca-Sempro<br>atau KRS Skripsi belum diambil, sistem<br>menolak dengan kode<br>DEFENSE_COOLDOWN_ACTIVE atau<br>KRS_THESIS_NOT_TAKEN.|
|**US-16**<br>**Approval Sidang**<br>**& Auto-Schedule**<br>**(P6 | K7)**|Sebagai Dosen Pembimbing dan Kaprodi,<br>saya ingin memberikan persetujuan sidang<br>secara berjenjang (Dospem -> Kaprodi)<br>yang langsung memicu penjadwalan ruang<br>sidang otomatis saat bertemu dengan hasil<br>cek KRS SIAKAD.|• GIVEN cabang paralel cek KRS SIAKAD<br>bernilai valid<br>• WHEN Dospem 1 & 2 memilih<br>APPROVED, antrean persetujuan Kaprodi<br>terbuka; dan saat Kaprodi memilih<br>APPROVED<br>• THEN Parallel Join (+) tercapai, sistem<br>mencatat ready_to_schedule_at = NOW()<br>(awal K7) dan langsung mengalokasikan<br>ruangan serta jadwal sidang bebas bentrok.|
|**US-17**<br>**Keputusan Sidang**<br>**& Sidang Ulang**<br>**(P6 | K7)**|Sebagai Dewan Penguji Sidang, saya ingin<br>menetapkan hasil sidang skripsi agar sistem<br>dapat langsung memproses kelulusan,<br>membuka siklus revisi, atau menjadwalkan<br>ulang sidang bagi yang tidak lulus.|• GIVEN pelaksanaan sidang skripsi telah<br>selesai<br>• WHEN Ketua Penguji menyimpan hasil<br>sidang, sistem mencatat<br>actual_executed_at = NOW() (akhir K7)<br>• THEN jika LULUS_TANPA_REVISI -> lanjut<br>ke kalkulasi nilai akhir; jika<br>LULUS_BERSYARAT_REVISI -> buka modul<br>revisi sidang; jika TIDAK_LULUS -> sistem<br>menjadwalkan Sidang Ulang<br>(attempt_number + 1) dalam rentang 1–2<br>minggu.|
|**US-18**<br>**Revisi Sidang**<br>**Satu Pintu**<br>**(P7 | K8)**|Sebagai Mahasiswa dan Dosen Penguji,<br>saya ingin proses unggah dan validasi revisi<br>pascasidang dilakukan dalam satu pintu<br>berbasis rubrik standar (tanpa duplikasi<br>Validasi Pra-Upload) agar pengesahan<br>naskah akhir lebih cepat.|• GIVEN mahasiswa berstatus<br>DEFENSE_REVISION<br>• WHEN mahasiswa mengunggah paket<br>revisi sidang (cycle_number = 1) dan<br>seluruh penguji menyetujui lewat checklist<br>rubrik<br>• THEN siklus revisi dinyatakan<br>APPROVED_COMPLETE, mahasiswa<br>tercatat lulus pada validasi pertama (KPI<br>K8), dan sistem memicu pemeriksaan<br>kelengkapan nilai akhir.|
|**US-19**<br>**Input & Hitung**<br>**Nilai Otomatis**<br>**(P8 | K9)**|Sebagai Dosen Pembimbing dan Penguji,<br>saya ingin menginput nilai komponen<br>sidang secara digital agar sistem<br>menghitung nilai akhir angka dan huruf<br>secara otomatis tanpa rekapitulasi manual.|• GIVEN sidang telah terlaksana<br>• WHEN seluruh Pembimbing dan Penguji<br>telah mengisi nilai komponen (Presentasi,<br>Penguasaan Materi, Metodologi & Hasil,<br>Penulisan) DAN status revisi sidang telah<br>selesai (atau lulus tanpa revisi)<br>• THEN Service Task otomatis menghitung<br>rata-rata tertimbang, mengonversi ke nilai<br>huruf (A/B+/B/C+/C), menyimpan ke<br>siakad_student_records, dan mengunci<br>timestamp grade_established_at = NOW()<br>(awal K9).|



|**ID & Modul**|**User Story (Sebagai... Saya ingin... Agar...)**|**Acceptance Criteria (Format Gherkin:**<br>**Given — When — Then)**|
|---|---|---|
|**US-20**<br>**Pengesahan KHS**<br>**& Push SIAKAD**<br>**(P8 | K9, K10)**|Sebagai Ketua Jurusan, saya ingin<br>mengesahkan nilai akhir skripsi secara<br>digital agar sistem langsung<br>mempublikasikan nilai tersebut ke KHS<br>mahasiswa di SIAKAD secara real-time.|• GIVEN nilai akhir telah ditetapkan<br>(grade_established_at tidak null)<br>• WHEN Ketua Jurusan mengonfirmasi<br>pengesahan digital KHS<br>• THEN Service Task mempublikasikan nilai<br>ke KHS SIAKAD, mengubah project_status<br>menjadi COMPLETED_GRADED, serta<br>mengunci khs_published_at = NOW() (titik<br>akhir KPI K9 dan KPI K10 — End Event).|
|**US-21**<br>**Boundary Timer**<br>**Reminder SLA**<br>**(P1, P2, P4, P7)**|Sebagai Sistem Background Worker, saya<br>ingin mengecek seluruh tugas validasi<br>dosen yang melewati batas SLA (2 atau 3<br>hari kerja) dan mengirimkan reminder<br>otomatis tanpa membatalkan tugas<br>tersebut.|• GIVEN terdapat record PENDING pada<br>topic_submissions, guidance_logs, atau<br>revision_cycles<br>• WHEN waktu saat ini melewati<br>sla_deadline_at (dihitung berdasarkan Hari<br>Kerja pada working_calendar)<br>• THEN sistem mencatat log ke tabel<br>sla_reminders dan mengirim notifikasi<br>pengingat ke dosen terkait, sementara<br>status tugas tetap PENDING (Non-<br>Interrupting).|
|**US-22**<br>**Dashboard**<br>**Kontrak KPI**<br>**(K1–K10)**|Sebagai Kaprodi dan Admin Prodi, saya<br>ingin melihat dashboard analitik capaian K1<br>–K10 secara real-time agar saya dapat<br>mengevaluasi peningkatan kinerja proses<br>To-Be dibandingkan baseline As-Is.|• GIVEN Kaprodi membuka halaman<br>Dashboard Evaluasi KPI<br>• WHEN sistem mengeksekusi query<br>agregasi K1–K10 pada periode semester<br>terpilih<br>• THEN sistem menampilkan nilai rata-rata<br>Hari Kerja (K1, K2, K4, K7, K9), Persentase<br>(K3, K5, K8), Rata-rata Siklus (K6), dan Hari<br>Kalender (K10) beserta grafik trennya.|



## **3. Spesifikasi Teknis Pencatatan Log & Mesin Perhitungan KPI (K1–K10)** 

Bagian ini merupakan pedoman teknis bagi Backend Developer dalam membangun modul KPITrackerService. Seluruh perhitungan wajib mematuhi Ketentuan Umum Pengukuran pada laporan Kelompok 8 (pembedaan Hari Kerja vs Hari Kalender, aturan siklus, dan larangan menimpa timestamp keputusan pertama). 

### **3.1 Fungsi Perhitungan Selisih Hari Kerja (Working Days Calculator)** 

Untuk KPI K1, K2, K4, K7, dan K9 yang menggunakan satuan Hari Kerja, sistem tidak boleh sekadar mengurangi timestamp secara mentah, melainkan wajib memfilter akhir pekan (Sabtu/Minggu) dan hari libur resmi pada tabel working_calendar. Berikut adalah fungsi SQL/PostgreSQL dan logika TypeScript/Node.js yang harus dipasang di Backend: 

```
-- FUNGSI POSTGRESQL: Menghitung selisih Hari Kerja presisi (termasuk pecahan jam kerja)
CREATE OR REPLACE FUNCTION calc_working_days(start_ts TIMESTAMP, end_ts TIMESTAMP)
RETURNS NUMERIC AS $$
DECLARE
    full_working_days INT;
    fractional_days NUMERIC;
BEGIN
    IF start_ts IS NULL OR end_ts IS NULL OR end_ts <= start_ts THEN
        RETURN 0;
    END IF;
    -- Hitung jumlah hari kerja utuh di antara tanggal mulai dan selesai
    SELECT COUNT(*) INTO full_working_days
```

```
    FROM working_calendar
    WHERE calendar_date > start_ts::DATE
      AND calendar_date < end_ts::DATE
      AND is_working_day = TRUE;
    -- Jika selesai di hari yang sama (dan hari tersebut adalah hari kerja)
    IF start_ts::DATE = end_ts::DATE THEN
        RETURN ROUND((EXTRACT(EPOCH FROM (end_ts - start_ts)) / 86400.0)::NUMERIC, 2);
    END IF;
    -- Tambahkan proporsi jam pada hari pertama dan hari terakhir
    fractional_days := (EXTRACT(EPOCH FROM ((start_ts::DATE + INTERVAL '1 day') - start_ts)) /
86400.0)
                     + (EXTRACT(EPOCH FROM (end_ts - end_ts::DATE)) / 86400.0);
    RETURN ROUND((full_working_days + fractional_days)::NUMERIC, 2);
END;
$$ LANGUAGE plpgsql;
```

### **3.2 Tabel Spesifikasi Event Listener & Aturan Immutability Timestamp KPI** 

|**ID KPI**|**Tabel & Kolom Timestamp**|**Event Pemicu di Backend**<br>**(Trigger)**|**Aturan Immutability &**<br>**Penanganan Edge Cases**|
|---|---|---|---|
|**K1**<br>**(Hari Kerja)**|Tabel: topic_submissions<br>• Start: submitted_at<br>• End: decided_at|• Start: Saat POST<br>/topics/submit lolos cek<br>format.<br>• End: Saat PATCH<br>/topics/{id}/validate<br>menghasilkan keputusan akhir<br>(ketiga pihak APPROVED, atau<br>salah satu REJECTED).|• Setiap baris<br>topic_submissions adalah 1<br>siklus independen.<br>• Waktu yang dihabiskan<br>mahasiswa untuk memperbaiki<br>proposal sebelum submit siklus<br>ke-2 TIDAK masuk ke dalam<br>durasi K1.|
|**K2**<br>**(Hari Kerja)**|Tabel: guidance_logs<br>• Start: submitted_at<br>• End: first_decision_at|• Start: Saat POST /guidance-<br>logs dibuat mahasiswa.<br>• End: Saat PATCH /guidance-<br>logs/{id}/validate pertama kali<br>dipanggil dosen.|• WAJIB WRITE-ONCE: Kolom<br>first_decision_at hanya boleh<br>diisi jika nilainya masih NULL.<br>• Jika dosen memilih<br>NEEDS_REVISION lalu<br>mahasiswa memperbaiki log<br>yang sama, first_decision_at<br>TIDAK BOLEH di-update lagi.|
|**K3**<br>**(Persen %)**|Tabel: topic_submissions<br>• Filter:<br>submission_cycle_number = 1<br>• Evaluasi:<br>final_decision_status|Dievaluasi saat siklus pertama<br>(submission_cycle_number = 1)<br>mencapai status akhir<br>(APPROVED atau REJECTED).|• Setiap mahasiswa hanya<br>dihitung 1 kali berdasarkan<br>pengajuan topik pertamanya.<br>• Jika siklus ke-1 REJECTED dan<br>siklus ke-2 APPROVED, status<br>pada siklus ke-1 tetap<br>REJECTED (tidak mengubah nilai<br>K3).|
|**K4**<br>**(Hari Kerja)**|Tabel: academic_events<br>• Filter: event_type = 'SEMPRO'<br>• Start: ready_to_schedule_at<br>• End: actual_executed_at|• Start: Saat Parallel Join (+)<br>Sempro terpenuhi.<br>• End: Saat penguji menginput<br>hasil Sempro (POST<br>/events/sempro/{id}/result).|• Titik awal BUKAN<br>registered_at (saat mahasiswa<br>klik daftar), melainkan<br>ready_to_schedule_at (saat<br>berkas & persetujuan<br>Dospem/Kaprodi lengkap).<br>• Jika Sempro Ulang, dihitung<br>sebagai baris event baru.|
|**K5**<br>**(Persen %)**|Tabel: revision_cycles<br>• Filter: revision_stage =<br>'SEMPRO' AND cycle_number =<br>1<br>• Evaluasi:|Dievaluasi saat seluruh penguji<br>selesai memvalidasi paket revisi<br>Sempro siklus ke-1<br>(cycle_number = 1).|• Penyebut: Hanya mahasiswa<br>yang wajib revisi Sempro<br>(LULUS_BERSYARAT_REVISI).<br>• Mahasiswa yang<br>LULUS_TANPA_REVISI tidak<br>masuk ke pembilang maupun|



|**ID KPI**|**Tabel & Kolom Timestamp**|**Event Pemicu di Backend**<br>**(Trigger)**|**Aturan Immutability &**<br>**Penanganan Edge Cases**|
|---|---|---|---|
||cycle_decision_status||penyebut K5.|
|**K6**<br>**(Siklus/Mhs)**|Tabel: revision_cycles<br>• Filter: revision_stage =<br>'SEMPRO'<br>• Agregasi: COUNT(id) /<br>COUNT(DISTINCT<br>academic_event_id)|Bertambah setiap kali<br>mahasiswa mengunggah paket<br>revisi Sempro baru (POST<br>/revisions/sempro/upload).|• 1 siklus = 1 paket unggahan<br>revisi hingga seluruh penguji<br>memberi keputusan.<br>• Hanya menghitung<br>mahasiswa yang diwajibkan<br>revisi Sempro.|
|**K7**<br>**(Hari Kerja)**|Tabel: academic_events<br>• Filter: event_type = 'SIDANG'<br>• Start: ready_to_schedule_at<br>• End: actual_executed_at|• Start: Saat Parallel Join (+)<br>Sidang terpenuhi (KRS SIAKAD<br>valid + Dospem & Kaprodi<br>setuju).<br>• End: Saat hasil sidang<br>disimpan penguji.|• Sama seperti K4,<br>menggunakan satuan Hari Kerja<br>dari ready_to_schedule_at<br>hingga actual_executed_at.|
|**K8**<br>**(Persen %)**|Tabel: revision_cycles<br>• Filter: revision_stage =<br>'SIDANG' AND cycle_number =<br>1<br>• Evaluasi:<br>cycle_decision_status|Dievaluasi saat seluruh penguji<br>selesai memvalidasi paket revisi<br>Sidang siklus ke-1<br>(cycle_number = 1).|• Penyebut: Hanya mahasiswa<br>yang wajib revisi pascasidang.<br>• Pembilang: Mahasiswa yang<br>pada cycle_number = 1<br>langsung berstatus<br>APPROVED_COMPLETE.|
|**K9**<br>**(Hari Kerja)**|Tabel: siakad_student_records<br>• Start: grade_established_at<br>• End: khs_published_at|• Start: Saat nilai komponen<br>lengkap & revisi sidang selesai<br>(Service Task Kalkulasi Nilai).<br>• End: Saat Kajur mengesahkan<br>KHS & sistem push ke SIAKAD.|• Mengukur kecepatan<br>administrasi akhir dari<br>penetapan nilai hingga tampil<br>di KHS mahasiswa dalam satuan<br>Hari Kerja.|
|**K10**<br>**(Hari Kalender)**|Tabel: thesis_projects &<br>siakad_student_records<br>• Start:<br>first_topic_submitted_at<br>• End: khs_published_at|• Start: Pengajuan topik<br>pertama kali.<br>• End: Nilai resmi terbit di KHS<br>SIAKAD (End Event).|• WAJIB HARI KALENDER<br>PENUH (termasuk<br>Sabtu/Minggu/Libur).<br>• Jika mahasiswa ganti topik<br>karena lewat 2 semester,<br>first_topic_submitted_at TIDAK<br>BOLEH di-reset agar total durasi<br>riil tetap tercatat.|



### **3.3 Query SQL Siap Pakai untuk Endpoint Dashboard KPI (GET /api/v1/analytics/kpi-summary)** 

Fullstack Developer atau AI Agent dapat langsung menanamkan query SQL berikut ke dalam repository analitik Backend untuk menghasilkan ke-10 metrik KPI sekaligus: 

```
-- QUERY REKAPITULASI KONTRAK KPI K1 S.D. K10 (POSTGRESQL)
SELECT
```

```
    -- K1: Rata-rata Waktu Penyelesaian Pengajuan Topik (Hari Kerja)
    ROUND(AVG(calc_working_days(ts.submitted_at, ts.decided_at)) FILTER (WHERE ts.decided_at IS
NOT NULL), 2) AS k1_avg_topic_days,
```

```
    -- K2: Rata-rata Waktu Validasi Bimbingan (Hari Kerja)
    (SELECT ROUND(AVG(calc_working_days(gl.submitted_at, gl.first_decision_at)), 2)
     FROM guidance_logs gl WHERE gl.first_decision_at IS NOT NULL) AS k2_avg_guidance_days,
    -- K3: Tingkat Keberhasilan Pengajuan Topik Pertama (%)
    ROUND(
```

```
        (COUNT(*) FILTER (WHERE ts.submission_cycle_number = 1 AND ts.final_decision_status =
'APPROVED')::NUMERIC /
         NULLIF(COUNT(*) FILTER (WHERE ts.submission_cycle_number = 1 AND
ts.final_decision_status IN ('APPROVED', 'REJECTED')), 0)) * 100, 2
    ) AS k3_first_topic_approval_rate,
```

```
    -- K4: Rata-rata Waktu Tunggu Jadwal Seminar Proposal (Hari Kerja)
```

```
    (SELECT ROUND(AVG(calc_working_days(ae.ready_to_schedule_at, ae.actual_executed_at)), 2)
     FROM academic_events ae WHERE ae.event_type = 'SEMPRO' AND ae.actual_executed_at IS NOT
NULL) AS k4_avg_sempro_wait_days,
    -- K5: Tingkat Persetujuan Revisi Proposal pada Validasi Pertama (%)
    (SELECT ROUND(
        (COUNT(*) FILTER (WHERE rc.cycle_number = 1 AND rc.cycle_decision_status =
'APPROVED')::NUMERIC /
         NULLIF(COUNT(*) FILTER (WHERE rc.cycle_number = 1 AND rc.cycle_decision_status IN
('APPROVED', 'REJECTED')), 0)) * 100, 2)
     FROM revision_cycles rc WHERE rc.revision_stage = 'SEMPRO') AS k5_sempro_first_rev_rate,
    -- K6: Rata-rata Jumlah Siklus Revisi Proposal (Siklus per Mahasiswa)
    (SELECT ROUND(COUNT(*)::NUMERIC / NULLIF(COUNT(DISTINCT rc.academic_event_id), 0), 2)
     FROM revision_cycles rc WHERE rc.revision_stage = 'SEMPRO') AS k6_avg_sempro_rev_cycles,
    -- K7: Rata-rata Waktu Tunggu Sidang Skripsi (Hari Kerja)
    (SELECT ROUND(AVG(calc_working_days(ae.ready_to_schedule_at, ae.actual_executed_at)), 2)
     FROM academic_events ae WHERE ae.event_type = 'SIDANG' AND ae.actual_executed_at IS NOT
NULL) AS k7_avg_defense_wait_days,
    -- K8: Tingkat Persetujuan Revisi Sidang pada Validasi Pertama (%)
    (SELECT ROUND(
        (COUNT(*) FILTER (WHERE rc.cycle_number = 1 AND rc.cycle_decision_status =
'APPROVED')::NUMERIC /
         NULLIF(COUNT(*) FILTER (WHERE rc.cycle_number = 1 AND rc.cycle_decision_status IN
('APPROVED', 'REJECTED')), 0)) * 100, 2)
     FROM revision_cycles rc WHERE rc.revision_stage = 'SIDANG') AS k8_defense_first_rev_rate,
    -- K9: Rata-rata Waktu Publikasi Nilai ke KHS (Hari Kerja)
    (SELECT ROUND(AVG(calc_working_days(sr.grade_established_at, sr.khs_published_at)), 2)
     FROM siakad_student_records sr WHERE sr.khs_published_at IS NOT NULL) AS
k9_avg_khs_publish_days,
    -- K10: Rata-rata Total Waktu Penyelesaian Skripsi (Hari Kalender Penuh)
    (SELECT ROUND(AVG(EXTRACT(EPOCH FROM (sr.khs_published_at - tp.first_topic_submitted_at)) /
86400.0)::NUMERIC, 1)
     FROM thesis_projects tp
     JOIN siakad_student_records sr ON sr.student_id = tp.student_id
     WHERE sr.khs_published_at IS NOT NULL) AS k10_avg_total_calendar_days
FROM topic_submissions ts;
```

