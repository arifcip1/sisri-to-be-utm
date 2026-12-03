**PRODUCT REQUIREMENTS DOCUMENT (PRD) — AI-AGENT READY SPECIFICATION** 

# **SISTEM INFORMASI SKRIPSI (SISRI) TERINTEGRASI SIAKAD BERBASIS PEMODELAN PROSES BISNIS TO-BE** 

Program Studi Teknik Informatika — Fakultas Teknik — Universitas Trunodjoyo Madura 

|**Atribut Dokumen**|**Keterangan Detail**|
|---|---|
|**Nama Proyek**|Pengembangan & Evaluasi Sistem Informasi Skripsi (SISRI)<br>Versi To-Be|
|**Mata Kuliah / Dosen Pengampu**|Pemodelan Proses Bisnis / Rika Yunitarini, ST., MT.|
|**Tim Penyusun (Kelompok 8)**|1. M. Arif (240411100084)<br>2. Muhammad Farrel Fastha (240411100114)<br>3. Ahmad Arfani (240411100090)<br>4. Badruz Zaman Ash Sholih (240411100140)<br>5. Nurhabibatul Umah (240411100169)|
|**Target Pengguna Dokumen**|Fullstack Developer & AI Coding Agent (Cursor, Windsurf,<br>GitHub Copilot)|
|**Cakupan Dokumen**|Visi Produk, RBAC, State Machine Skripsi, Spesifikasi<br>Fungsional (FR-1 s.d. FR-10), Aturan Boundary Timer SLA,<br>Algoritma Kontrak KPI (K1–K10), & Non-Functional<br>Requirements|
|**Status & Versi**|Final Release v1.0 — Selaras penuh dengan BPMN To-Be,<br>Analisis Pain Point (P1–P8), & ERD 14 Tabel|



## **1. Ringkasan Eksekutif & Penyelarasan Strategi BPI** 

Dokumen Product Requirements Document (PRD) ini menerjemahkan rancangan BPMN To-Be Sistem Informasi Skripsi (SISRI) ke dalam spesifikasi teknis perangkat lunak yang terstruktur, deterministik, dan bebas ambiguitas. Sistem SISRI To-Be dirancang untuk menggantikan alur proses As-Is yang masih terfragmentasi, meminimalkan antrean validasi manual melalui mekanisme Service Level Agreement (Boundary Timer), mengotomatiskan penjadwalan melalui persetujuan paralel, serta mengintegrasikan pangkalan data SISRI langsung dengan Sistem Informasi Akademik (SIAKAD). 

### **1.1 Matriks Transformasi Pain Point (P1–P8) ke Fitur Sistem & Kontrak KPI (K1–K10)** 

Setiap fitur yang didefinisikan di dalam PRD ini wajib berorientasi pada penyelesaian delapan titik masalah utama (P1–P8) dan menyediakan pencatatan waktu (timestamp) presisi untuk menghitung sepuluh Key Performance Indicator (K1–K10): 

|**ID Pain Point**|**Masalah pada Proses**<br>**As-Is**|**Strategi BPI**|**Solusi Fitur pada**<br>**SISRI To-Be**|**KPI Terkait**|
|---|---|---|---|---|
|**P1**<br>**(Prioritas: Tinggi)**|Persetujuan topik &<br>pembimbing<br>memerlukan waktu|Standardization +<br>Automation|Validasi kelengkapan<br>format proposal<br>otomatis saat unggah,|K1, K3|
||tunggu lama dan||informasi||
||berulang jika ditolak.||kuota/bidang dosen||



|**ID Pain Point**|**Masalah pada Proses**<br>**As-Is**|**Strategi BPI**|**Solusi Fitur pada**<br>**SISRI To-Be**|**KPI Terkait**|
|---|---|---|---|---|
||||real-time, serta<br>Boundary Timer SLA<br>pada validasi dosen &<br>Kaprodi.||
|**P2**<br>**(Prioritas: Tinggi)**|Pencatatan dan<br>validasi log bimbingan<br>menghambat<br>pemenuhan syarat<br>minimal seminar.|Automation +<br>Integration|Pencatatan log<br>bimbingan terpusat di<br>SISRI dengan<br>penghitung syarat<br>otomatis (minimal 4<br>log disetujui) dan<br>Boundary Timer SLA<br>validasi dosen.|K2|
|**P3**<br>**(Prioritas: Tinggi)**|Persetujuan<br>berjenjang dan<br>penjadwalan seminar<br>proposal<br>menimbulkan waktu<br>tunggu.|Simplification +<br>Parallel|Penghapusan<br>persetujuan duplikat<br>di penguji; eksekusi<br>paralel (Parallel<br>Gateway) cek berkas<br>sistem & persetujuan<br>dosen/Kaprodi, diikuti<br>alokasi jadwal<br>otomatis.|K4|
|**P4**<br>**(Prioritas: Tinggi)**|Revisi proposal harus<br>diperbaiki dan<br>divalidasi berulang kali<br>tanpa standar jelas.|Standardization +<br>Simplify + Control|Penyatuan alur<br>unggah revisi satu<br>pintu, checklist rubrik<br>revisi terstandar bagi<br>penguji, serta<br>Boundary Timer SLA<br>pemeriksaan revisi.|K5, K6|
|**P5**<br>**(Prioritas: Sedang)**|Validasi hasil<br>penelitian dan<br>keterlambatan riset<br>berisiko melewati<br>batas maksimal 2<br>semester.|Control|Pemantauan durasi<br>penelitian otomatis<br>(peringatan dini H-60,<br>H-30, H-14 sebelum<br>batas 2 semester),<br>mekanisme paksa<br>ganti topik jika<br>kedaluwarsa, &<br>validasi riset terpadu.|K10|
|**P6**<br>**(Prioritas: Tinggi)**|Persetujuan<br>pendaftaran dan<br>penentuan jadwal<br>sidang skripsi<br>menimbulkan waktu<br>tunggu lama.|Integration +<br>Parallel|Pengecekan otomatis<br>KRS Skripsi di SIAKAD<br>berjalan paralel<br>dengan persetujuan<br>Pembimbing &<br>Kaprodi (Parallel<br>Gateway), dilanjutkan<br>alokasi jadwal & ruang<br>sidang otomatis.|K7|
|**P7**<br>**(Prioritas: Tinggi)**|Alur revisi pascasidang<br>memiliki duplikasi<br>validasi (Pra-Upload &<br>Final) dan siklus|Standardization +<br>Simplify + Control|Penghapusan tahapan<br>Validasi Pra-Upload;<br>penyederhanaan<br>menjadi satu siklus|K8|



|**ID Pain Point**|**Masalah pada Proses**<br>**As-Is**|**Strategi BPI**|**Solusi Fitur pada**<br>**SISRI To-Be**|**KPI Terkait**|
|---|---|---|---|---|
||berulang.||unggah revisi sidang<br>dengan rubrik<br>terstandar dan<br>Boundary Timer SLA.||
|**P8**<br>**(Prioritas: Sedang)**|Rekapitulasi nilai<br>manual dan publikasi<br>ke KHS tertunda oleh<br>proses administrasi<br>akhir.|Integration +<br>Automation|Kalkulasi nilai akhir<br>otomatis dari rubrik<br>penilaian pembimbing<br>& penguji begitu revisi<br>disetujui, serta<br>sinkronisasi langsung<br>(Service Task) ke KHS<br>SIAKAD.|K9, K10|



## **2. Aktor Sistem & Matriks Hak Akses (RBAC)** 

Sistem mengimplementasikan Role-Based Access Control (RBAC) berbasis token autentikasi. Satu akun Dosen dapat memiliki peran kontekstual yang berbeda pada mahasiswa yang berbeda (misalnya menjadi Dosen Wali/Pembimbing 1 bagi Mahasiswa A, menjadi Dosen Pembimbing 2 bagi Mahasiswa B, dan menjadi Dosen Penguji bagi Mahasiswa C). 

|**Peran Aktor (Role)**|**Kode Enum DB**|**Tanggung Jawab & Hak Akses Utama**<br>**di Sistem**|
|---|---|---|
|**Mahasiswa**|MAHASISWA|Memilih jalur inisiasi (Reguler/MBKM<br>Riset), mengajukan topik & calon<br>Pembimbing 2, menginput log<br>bimbingan, mendaftar Sempro &<br>Sidang, mengunggah paket revisi,<br>memantau progres SLA, dan melihat<br>nilai akhir KHS.|
|**Dosen Wali / Pembimbing 1**|DOSEN (Konteks: supervisor_1)|Otomatis ditugaskan dari data SIAKAD<br>mahasiswa. Memvalidasi pengajuan<br>topik & calon Pembimbing 2,<br>memvalidasi log bimbingan, menyetujui<br>pendaftaran Sempro & Sidang,<br>memvalidasi hasil penelitian, dan<br>menginput nilai komponen<br>pembimbing.|
|**Dosen Pembimbing 2**|DOSEN (Konteks: supervisor_2)|Dipilih berdasarkan kesesuaian bidang<br>minat & ketersediaan kuota.<br>Memvalidasi kesediaan membimbing<br>topik, memvalidasi log bimbingan,<br>menyetujui Sempro & Sidang,<br>memvalidasi hasil penelitian, dan<br>menginput nilai pembimbing.|
|**Dosen Penguji**|DOSEN (Konteks: examiner)|Dialokasikan otomatis oleh sistem pada<br>jadwal Sempro & Sidang. Menentukan<br>hasil keputusan Sempro/Sidang,|



|**Peran Aktor (Role)**|**Kode Enum DB**|**Tanggung Jawab & Hak Akses Utama**<br>**di Sistem**|
|---|---|---|
|||mengisi checklist rubrik revisi,<br>memvalidasi paket revisi mahasiswa,<br>dan menginput nilai komponen penguji.|
|**Ketua Program Studi**|KAPRODI|Memberikan persetujuan akhir<br>pengajuan topik & pembimbing,<br>memberikan persetujuan paralel<br>pendaftaran Sempro & Sidang,<br>memantau dashboard KPI Prodi (K1–<br>K10), dan menyetujui penggantian<br>penguji darurat.|
|**Ketua Jurusan**|KAJUR|Melakukan<br>pengesahan/penandatanganan secara<br>digital terhadap Kartu Hasil Studi (KHS)<br>pada tahap administrasi akhir sebelum<br>nilai resmi dipublikasikan.|
|**Admin Prodi / Pengelola SISRI**|ADMIN_PRODI|Mengelola master data (ruangan,<br>bidang minat, kalender hari kerja resmi,<br>kuota dosen), menangani penggantian<br>dosen penguji berhalangan pada hari-H,<br>serta mengekspor laporan evaluasi<br>kontrak KPI.|
|**Sistem Otomatis (SISRI Engine)**|SYSTEM_WORKER|Mengeksekusi Service Task: cek<br>prasyarat 120 SKS & KRS SIAKAD,<br>validasi format berkas, eksekusi<br>Boundary Timer SLA & pengiriman<br>reminder, alokasi jadwal & ruangan<br>otomatis, serta kalkulasi & sinkronisasi<br>nilai ke KHS.|



## **3. Siklus Hidup Status Skripsi (State Machine)** 

Untuk menjaga integritas alur BPMN To-Be, kolom project_status pada tabel thesis_projects harus dikendalikan secara ketat menggunakan pola State Machine. Frontend dan Backend dilarang mengizinkan mahasiswa melompati tahapan tanpa memenuhi syarat transisi (Guard Condition) di bawah ini: 

|**Status Saat Ini**<br>**(State)**|**Event Pemicu**<br>**(Trigger)**|**Syarat Transisi**<br>**(Guard Condition)**|**Status Tujuan**|**Aksi Otomatis**<br>**Sistem (Side Effect)**|
|---|---|---|---|---|
|**[INIT / BELUM ADA]**|Mahasiswa membuat<br>pengajuan topik baru|SKS >= 120 & MK<br>Wajib Lulus (Reguler)<br>ATAU Lulus MBKM<br>Riset; format berkas<br>valid.|TOPIC_SUBMISSION|Set<br>first_topic_submitted_<br>at (K10), submitted_at<br>(K1), dan aktifkan SLA<br>Timer P1.|
|**TOPIC_SUBMISSION**|Kaprodi &<br>Pembimbing<br>menyetujui topik|sup1 = APPROVED,<br>sup2 = APPROVED,<br>kaprodi = APPROVED.|GUIDANCE_PROPOSAL|Set decided_at (K1),<br>kirim notifikasi<br>persetujuan, buka<br>akses modul Log<br>Bimbingan.|



|**Status Saat Ini**<br>**(State)**|**Event Pemicu**<br>**(Trigger)**|**Syarat Transisi**<br>**(Guard Condition)**|**Status Tujuan**|**Aksi Otomatis**<br>**Sistem (Side Effect)**|
|---|---|---|---|---|
|**TOPIC_SUBMISSION**|Salah satu menolak<br>pengajuan topik|sup1/sup2/kaprodi =<br>REJECTED.|TOPIC_SUBMISSION<br>(Siklus Baru)|Set decided_at (K1)<br>pada siklus lama; saat<br>ajukan ulang,<br>increment<br>submission_cycle_nu<br>mber (+1).|
|**GUIDANCE_PROPOSA**<br>**L**|Mahasiswa mendaftar<br>Seminar Proposal|Jumlah guidance_logs<br>berstatus APPROVED<br>pada fase<br>PRE_SEMPRO >= 4<br>kali.|SEMPRO_REGISTERED|Pecah Parallel<br>Gateway: jalankan<br>verifikasi berkas<br>otomatis & kirim<br>request approval ke<br>Dospem + Kaprodi.|
|**SEMPRO_REGISTERED**|Hasil Sempro<br>ditetapkan: Lulus<br>Tanpa Revisi|event_result =<br>LULUS_TANPA_REVISI.|RESEARCH_IN_PROGR<br>ESS|Set<br>actual_executed_at<br>(K4),<br>research_started_at,<br>min_defense_eligible_<br>date (+2 bulan),<br>max_research_deadlin<br>e_at (+2 semester).|
|**SEMPRO_REGISTERED**|Hasil Sempro<br>ditetapkan: Lulus<br>Bersyarat|event_result =<br>LULUS_BERSYARAT_R<br>EVISI.|SEMPRO_REVISION|Set<br>actual_executed_at<br>(K4), buka form<br>unggah paket revisi<br>Sempro siklus ke-1.|
|**SEMPRO_REGISTERED**|Hasil Sempro<br>ditetapkan: Tidak<br>Lulus|event_result =<br>TIDAK_LULUS.|GUIDANCE_PROPOSAL<br>(Sempro Ulang)|Set<br>actual_executed_at<br>(K4), wajibkan<br>mahasiswa daftar<br>Sempro Ulang<br>(attempt_number +<br>1).|
|**SEMPRO_REVISION**|Seluruh penguji<br>menyetujui revisi<br>Sempro|Seluruh baris<br>revision_approvals<br>pada siklus aktif<br>berstatus APPROVED.|RESEARCH_IN_PROGR<br>ESS|Set<br>cycle_completed_at<br>(K5, K6), set<br>research_started_at &<br>timer batas penelitian<br>2 semester (P5).|
|**RESEARCH_IN_PROGR**<br>**ESS**|Batas waktu 2<br>semester terlewati<br>(Timer P5)|Waktu sekarang ><br>max_research_deadlin<br>e_at dan belum lulus<br>sidang.|EXPIRED_CHANGE_TO<br>PIC|Batalkan topik aktif;<br>wajibkan mahasiswa<br>mengulang dari<br>pengajuan topik baru<br>(first_topic_submitted<br>_at tetap<br>dipertahankan untuk<br>K10).|
|**RESEARCH_IN_PROGR**<br>**ESS**|Mahasiswa mendaftar<br>Sidang Skripsi|Hasil riset divalidasi<br>Dospem 1 & 2, tanggal<br>>=|DEFENSE_REGISTERED|Pecah Parallel<br>Gateway: Service Task<br>Cek KRS SIAKAD|



|**Status Saat Ini**<br>**(State)**|**Event Pemicu**<br>**(Trigger)**|**Syarat Transisi**<br>**(Guard Condition)**|**Status Tujuan**|**Aksi Otomatis**<br>**Sistem (Side Effect)**|
|---|---|---|---|---|
|||min_defense_eligible_<br>date (2 bulan), &<br>waktu < 2 semester.||berjalan paralel<br>dengan persetujuan<br>Dospem -> Kaprodi.|
|**DEFENSE_REGISTERED**|Hasil Sidang: Lulus<br>Tanpa Revisi|event_result =<br>LULUS_TANPA_REVISI<br>& seluruh nilai<br>penguji/pembimbing<br>terinput.|COMPLETED_GRADED|Set<br>actual_executed_at<br>(K7), jalankan Service<br>Task Kalkulasi Nilai<br>(K9) & Publikasi<br>otomatis ke KHS<br>SIAKAD (K10).|
|**DEFENSE_REGISTERED**|Hasil Sidang: Lulus<br>Dengan Revisi|event_result =<br>LULUS_BERSYARAT_R<br>EVISI.|DEFENSE_REVISION|Set<br>actual_executed_at<br>(K7), buka form<br>unggah paket revisi<br>Sidang siklus ke-1.|
|**DEFENSE_REGISTERED**|Hasil Sidang: Tidak<br>Lulus|event_result =<br>TIDAK_LULUS.|RESEARCH_IN_PROGR<br>ESS (Sidang Ulang)|Jadwalkan ulang<br>Sidang Skripsi<br>(attempt_number + 1)<br>dalam rentang<br>estimasi 1–2 minggu.|
|**DEFENSE_REVISION**|Seluruh penguji<br>menyetujui revisi<br>Sidang|Seluruh<br>revision_approvals<br>berstatus APPROVED<br>& nilai komponen<br>lengkap.|COMPLETED_GRADED|Set<br>cycle_completed_at<br>(K8), jalankan Service<br>Task Kalkulasi Nilai<br>Akhir & Publikasi<br>otomatis ke KHS<br>SIAKAD (K9, K10).|



## **4. Spesifikasi Kebutuhan Fungsional (Functional Requirements)** 

Bagian ini merinci sepuluh modul fungsional yang wajib dibangun oleh Fullstack Developer. Setiap kebutuhan dilengkapi dengan aturan validasi input, logika pemrosesan sistem, serta kriteria penerimaan (Acceptance Criteria). 

### **4.1 Modul 1: Integrasi Prasyarat SIAKAD & Inisiasi Skripsi (Start Event)** 

- **FR-1.1 — Sinkronisasi Prasyarat Akademik SIAKAD:** Saat mahasiswa login ke SISRI, sistem otomatis membaca tabel siakad_student_records untuk memeriksa total SKS yang telah ditempuh (wajib >= 120 SKS), status kelulusan seluruh mata kuliah wajib (mandatory_courses_passed = true), serta mengambil data Dosen Wali (academic_advisor_id) untuk ditetapkan otomatis sebagai Dosen Pembimbing 1. 

- **FR-1.2 — Pemilihan Jalur Inisiasi (Dua Start Event):** Sistem menyediakan 2 opsi jalur memulai skripsi sesuai pemodelan BPMN: (1) Jalur Reguler, di mana mahasiswa menginput tanggal konsultasi awal bersama Dosen Wali dan mengunggah draf topik; atau (2) Jalur MBKM Riset, khusus mahasiswa dengan is_mbkm_research_completed = true untuk langsung mengonversi laporan riset MBKM menjadi proposal skripsi. 

- **FR-1.3 — Direktori Ketersediaan & Kuota Dosen Pembimbing 2:** Untuk mengatasi masalah mahasiswa kesulitan mencari pembimbing pada bidang spesifik (seperti kasus bidang IoT), halaman pengajuan 

menampilkan daftar dosen berdasarkan bidang keahlian (research_fields) beserta sisa kuota bimbingan aktif (supervision_quota). Jika kuota dosen bidang terkait penuh, sistem menampilkan dosen alternatif yang direkomendasikan prodi. 

### **4.2 Modul 2: Pengajuan Topik & Dosen Pembimbing (Solusi P1 | KPI K1, K3)** 

- **FR-2.1 — Validasi Format & Standar Pengajuan Otomatis (Service Task):** Saat mahasiswa menekan tombol Kirim Pengajuan Topik, Service Task sistem otomatis memverifikasi keberadaan file Draft Proposal (PDF, maks 10 MB), kelengkapan metadata bidang minat, kesesuaian kuota calon Pembimbing 2, dan tanggal diskusi Dosen Wali. Jika valid, kolom is_auto_format_valid diset true dan pengajuan diteruskan ke dosen. 

- **FR-2.2 — Pencatatan Siklus Pengajuan & Persetujuan:** Pengajuan pertama seorang mahasiswa dicatat dengan submission_cycle_number = 1 dan menetapkan thesis_projects.first_topic_submitted_at. Dosen Pembimbing 1, Calon Dosen Pembimbing 2, dan Kaprodi melakukan validasi (APPROVED / REJECTED) melalui dashboard masing-masing. Jika ada yang menolak, status siklus menjadi REJECTED, timestamp decided_at langsung direkam untuk perhitungan K1, dan mahasiswa dapat mengajukan ulang sebagai siklus baru (submission_cycle_number = 2, dst.). 

- **FR-2.3 — Boundary Timer SLA Validasi Topik:** Setiap pengajuan topik memiliki batas waktu respons (sla_deadline_at = submitted_at + 3 hari kerja). Jika hingga batas waktu tersebut keputusan belum diberikan, Background Worker mengeksekusi Non-Interrupting Boundary Timer untuk mengirim pengingat otomatis ke Dosen/Kaprodi terkait tanpa membatalkan pengajuan. 

### **4.3 Modul 3: Pencatatan & Validasi Log Bimbingan Terintegrasi (Solusi P2 | KPI K2)** 

- **FR-3.1 — Input Log Bimbingan Terpusat:** Mahasiswa mencatat setiap sesi bimbingan (baik tatap muka maupun daring) ke dalam SISRI dengan mengisi tanggal bimbingan, dosen pembimbing yang dituju (Pembimbing 1 atau 2), ringkasan diskusi, dan mengunggah file draf progres terbaru. 

- **FR-3.2 — Validasi Log & Perekaman Keputusan Pertama (KPI K2):** Dosen Pembimbing memeriksa log yang masuk dan memilih status APPROVED atau NEEDS_REVISION. Saat dosen pertama kali memberikan keputusan atas sebuah log, sistem wajib mengisi kolom first_decision_at (tidak boleh tertimpa jika mahasiswa mengedit ulang log tersebut) guna menjamin akurasi rumus KPI K2. 

- **FR-3.3 — Penghitung Prasyarat Bimbingan Otomatis & SLA Timer:** Sistem menampilkan progress bar jumlah bimbingan yang telah berstatus APPROVED. Tombol pendaftaran Seminar Proposal terkunci secara sistem hingga jumlah log bimbingan fase PRE_SEMPRO yang disetujui mencapai minimal 4 kali. Jika dosen belum memvalidasi log dalam 2 hari kerja (sla_deadline_at), Boundary Timer mengirim pengingat otomatis. 

### **4.4 Modul 4: Seminar Proposal — Persetujuan Paralel & Penjadwalan Otomatis (Solusi P3 | KPI K4)** 

- **FR-4.1 — Pendaftaran & Eksekusi Parallel Gateway (+) Sempro:** Ketika mahasiswa mendaftar Sempro dan mengunggah Berkas Syarat Sempro, sistem mengeksekusi dua cabang paralel secara bersamaan: (1) Cabang Sistem secara otomatis memverifikasi kelengkapan berkas dan syarat >= 4 bimbingan; (2) Cabang Aktor mengirimkan permintaan persetujuan ke Dosen Pembimbing dan Kaprodi (tanpa melalui persetujuan Dosen Penguji). 

- **FR-4.2 — Parallel Join (+) & Alokasi Jadwal/Ruang/Penguji Otomatis:** Begitu kedua cabang paralel terpenuhi, sistem mencatat timestamp ready_to_schedule_at (titik awal KPI K4) dan langsung mengeksekusi Service Task untuk mengalokasikan ruangan yang tersedia (rooms), slot waktu seminar, serta menugaskan dosen penguji berdasarkan kesesuaian bidang minat dan beban menguji. 

- **FR-4.3 — Manajemen Kehadiran Hari-H & Hasil Seminar Proposal:** Pada hari pelaksanaan, jika terdapat dosen penguji yang berhalangan hadir, Admin Prodi/Kaprodi dapat menggunakan fitur Penggantian Penguji Darurat pada hari yang sama (attendance_status = ABSENT_REPLACED) tanpa merusak jadwal. 

Setelah presentasi selesai, penguji menetapkan hasil: LULUS_TANPA_REVISI, LULUS_BERSYARAT_REVISI, atau TIDAK_LULUS (wajib daftar Sempro Ulang), dan sistem mencatat actual_executed_at (titik akhir KPI K4). 

### **4.5 Modul 5: Siklus Revisi Proposal Terstandar (Solusi P4 | KPI K5, K6)** 

- **FR-5.1 — Pengumpulan Paket Revisi Satu Pintu:** Bagi mahasiswa dengan hasil LULUS_BERSYARAT_REVISI, sistem membuka form unggah revisi terpadu (Mengajukan & Upload Revisi Proposal). Setiap pengumpulan berkas revisi dicatat sebagai satu paket siklus utuh pada tabel revision_cycles (dimulai dari cycle_number = 1). 

- **FR-5.2 — Validasi Rubrik Terstandar & Indikator Multi-Penguji:** Setiap dosen penguji memeriksa revisi menggunakan daftar periksa kriteria standar (rubric_criteria_checklist). Jika seluruh penguji memilih APPROVED pada cycle_number = 1, mahasiswa tercatat berhasil pada validasi pertama (meningkatkan KPI K5). Jika ada penguji yang memilih RETURNED_FOR_REVISION, siklus saat ini ditutup sebagai REJECTED_NEEDS_REWORK, dan unggahan perbaikan mahasiswa berikutnya otomatis tercatat sebagai cycle_number = 2 (menambah penghitung siklus pada KPI K6). 

- **FR-5.3 — Boundary Timer SLA Pemeriksaan Revisi Proposal:** Sistem menetapkan batas waktu pemeriksaan paket revisi selama 3 hari kerja sejak mahasiswa mengunggah file. Apabila penguji belum memberikan validasi hingga batas waktu habis, Boundary Timer mengirimkan notifikasi pengingat otomatis. 

### **4.6 Modul 6: Kontrol Pelaksanaan Penelitian & Batas Waktu 2 Semester (Solusi P5 | KPI K10)** 

- **FR-6.1 — Penetapan Jeda Minimal 2 Bulan & Batas Maksimal 2 Semester:** Saat proposal dinyatakan lulus (atau revisi Sempro selesai divalidasi), sistem mengaktifkan status RESEARCH_IN_PROGRESS dan mengunci dua parameter waktu: (1) min_defense_eligible_date = tanggal lulus Sempro + 2 bulan (mahasiswa tidak bisa daftar sidang sebelum tanggal ini meskipun riset selesai lebih cepat); (2) max_research_deadline_at = tanggal lulus Sempro + 2 semester. 

- **FR-6.2 — Service Task Peringatan Dini & Eksekusi Ganti Topik Otomatis:** Sistem memantau durasi penelitian secara berkala dan mengirimkan peringatan dini (warning notification) pada H-60, H-30, dan H-14 sebelum batas 2 semester berakhir. Apabila mahasiswa melewati max_research_deadline_at, Boundary Timer menghentikan proses penelitian (status EXPIRED_CHANGE_TOPIC) dan mewajibkan mahasiswa melakukan aktivitas Membatalkan dan Mengganti Topik dari awal. 

- **FR-6.3 — Validasi Hasil Penelitian Sebelum Sidang:** Selama masa penelitian, mahasiswa melanjutkan log bimbingan fase RESEARCH_AND_PRE_DEFENSE. Sebelum mendaftar sidang, Dosen Pembimbing 1 dan 2 wajib menekan tombol Validasi Hasil Penelitian di SISRI. 

### **4.7 Modul 7: Pendaftaran Sidang Skripsi, Persetujuan Paralel & Jadwal Otomatis (Solusi P6 | KPI K7)** 

- **FR-7.1 — Eksekusi Parallel Gateway (+) Pendaftaran Sidang Skripsi:** Saat mahasiswa mendaftar sidang dan mengunggah Naskah Skripsi Final, sistem langsung memecah alur melalui Parallel Gateway sesuai rancangan BPMN To-Be yang telah disepakati: 

   - Cabang Paralel 1 (Sistem): Service Task Cek Otomatis KRS SIAKAD & Syarat Sidang memeriksa apakah kolom is_thesis_krs_taken pada tabel siakad_student_records bernilai true, jeda minimal 2 bulan terpenuhi, dan hasil riset telah divalidasi pembimbing. 

   - Cabang Paralel 2 (Aktor): Permintaan persetujuan dikirimkan kepada Dosen Pembimbing, dan setelah Dosen Pembimbing menyetujui, otomatis diteruskan ke Kaprodi untuk persetujuan akhir. 

- **FR-7.2 — Parallel Join (+) & Alokasi Jadwal Sidang Otomatis:** Ketika Cabang Paralel 1 (KRS SIAKAD valid) dan Cabang Paralel 2 (Pembimbing & Kaprodi setuju) bertemu di titik Parallel Join (+), sistem mencatat 

timestamp ready_to_schedule_at (titik awal KPI K7) dan mengeksekusi Service Task Alokasi Otomatis Jadwal & Ruang Sidang. 

- **FR-7.3 — Pelaksanaan Sidang & Percabangan Keputusan Dewan Penguji:** Saat sidang selesai dilaksanakan (actual_executed_at tercatat sebagai titik akhir KPI K7), dewan penguji memilih satu dari tiga keputusan di Exclusive Gateway Hasil Sidang: 

   1. LULUS_TANPA_REVISI: Alur langsung melompati modul revisi menuju Service Task Kalkulasi & Penetapan Nilai Akhir. 

   2. LULUS_BERSYARAT_REVISI: Alur masuk ke Modul Revisi Pasca-Sidang. 

   3. TIDAK_LULUS: Sistem mengarahkan ke aktivitas Menjadwalkan Ulang Sidang Skripsi (Sidang Ulang) dengan rentang penjadwalan kembali 1 hingga 2 minggu. 

### **4.8 Modul 8: Siklus Revisi Pasca-Sidang Terpadu (Solusi P7 | KPI K8)** 

- **FR-8.1 — Penghapusan Duplikasi Validasi & Unggah Revisi Sidang Satu Pintu:** Sistem menghapus pemisahan aktivitas Validasi Pra-Upload dan Memvalidasi Revisi Sidang yang ada pada model As-Is, menggantinya menjadi satu alur tunggal: Mahasiswa mengunggah File Revisi Sidang -> Dosen Penguji memeriksa dengan rubrik standar -> Exclusive Gateway Revisi Sidang Disetujui? (Ya/Tidak). 

- **FR-8.2 — Pencatatan Validasi Pertama (KPI K8) & SLA Timer Revisi Sidang:** Sama seperti revisi proposal, sistem mencatat cycle_number untuk setiap paket revisi sidang guna menghitung persentase mahasiswa yang disetujui pada pemeriksaan pertama (KPI K8), dilengkapi Boundary Timer SLA 3 hari kerja untuk mencegah keterlambatan validasi dosen penguji. 

### **4.9 Modul 9: Kalkulasi Nilai Otomatis & Publikasi ke KHS SIAKAD (Solusi P8 | KPI K9, K10)** 

- **FR-9.1 — Form Penilaian Sidang Digital & Kalkulasi Otomatis (Service Task):** Dosen Pembimbing dan Dosen Penguji menginput nilai komponen (Presentasi, Penguasaan Materi, Metodologi & Hasil, Standar Penulisan) ke tabel assessment_scores. Begitu status kelulusan tanpa revisi atau validasi revisi sidang selesai (APPROVED_COMPLETE), Service Task Kalkulasi & Penetapan Nilai Akhir menghitung nilai rata-rata tertimbang, mengonversinya ke nilai huruf (A/B+/B/C+/C), serta mencatat timestamp grade_established_at (titik awal KPI K9). 

- **FR-9.2 — Integrasi & Publikasi Nilai Otomatis ke KHS SIAKAD (End Event):** Setelah nilai akhir ditetapkan dan disahkan secara digital oleh Ketua Jurusan (kajur_signed_by), Service Task Integrasi & Publikasi Nilai ke KHS SIAKAD langsung memperbarui data KHS mahasiswa secara real-time, mengubah status skripsi menjadi COMPLETED_GRADED, dan mencatat timestamp khs_published_at (titik akhir KPI K9 dan KPI K10 — End Event). 

### **4.10 Modul 10: Engine Evaluasi Kontrak KPI (K1–K10) & Kalender Kerja** 

- **FR-10.1 — Kalkulator Hari Kerja (Working Day Engine):** Sistem menyediakan fungsi utilitas getWorkingDaysDiff(start_timestamp, end_timestamp) yang mengecualikan hari Sabtu, Minggu, dan tanggal merah yang terdaftar pada tabel working_calendar. Fungsi ini wajib digunakan untuk seluruh KPI bersatuan Hari Kerja (K1, K2, K4, K7, K9), sedangkan KPI K10 menggunakan selisih Hari Kalender penuh. 

- **FR-10.2 — Dashboard Monitoring Kontrak KPI (K1–K10):** Kaprodi dan Admin Prodi memiliki halaman khusus yang menampilkan capaian aktual K1–K10 per bulan dan per semester, membandingkan performa baseline As-Is dengan target To-Be, serta menyoroti tahapan atau akun dosen yang sering melewati batas waktu SLA. 

## **5. Spesifikasi Teknis Background Jobs & Boundary Timer SLA** 

Agar empat ikon Boundary Timer pada aktivitas validasi dosen dan satu Boundary Timer batas penelitian 2 semester pada BPMN To-Be berfungsi secara nyata, Backend Developer wajib mengimplementasikan Cron Job / Task Scheduler dengan ketentuan berikut: 

|**Kode Timer**|**Titik Aktivitas BPMN**<br>**To-Be**|**Tipe BPMN Timer**|**Ambang Waktu**<br>**(SLA)**|**Logika Aksi Otomatis**<br>**Sistem (Service Task)**|
|---|---|---|---|---|
|**TIMER-01**|Memvalidasi<br>Pengajuan Topik (P1)|Non-Interrupting<br>(Garis Putus-putus)|3 Hari Kerja sejak<br>submitted_at|Cek topic_submissions<br>berstatus PENDING<br>yang melewati<br>sla_deadline_at. Buat<br>record di<br>sla_reminders & kirim<br>notifikasi<br>WA/Email/In-App ke<br>Dosen/Kaprodi terkait.<br>Tugas validasi tetap<br>aktif.|
|**TIMER-02**|Memvalidasi Log<br>Bimbingan (P2)|Non-Interrupting<br>(Garis Putus-putus)|2 Hari Kerja sejak<br>submitted_at|Cek guidance_logs<br>berstatus PENDING<br>yang melewati<br>sla_deadline_at. Kirim<br>reminder otomatis ke<br>Dosen Pembimbing<br>terkait agar syarat 4<br>bimbingan mahasiswa<br>tidak terhambat.|
|**TIMER-03**|Memvalidasi Revisi<br>Sempro (P4)|Non-Interrupting<br>(Garis Putus-putus)|3 Hari Kerja sejak<br>submitted_at|Cek revision_cycles<br>(stage = SEMPRO)<br>berstatus PENDING<br>yang melewati<br>sla_deadline_at. Kirim<br>reminder ke Dosen<br>Penguji yang belum<br>mengisi<br>revision_approvals.|
|**TIMER-04**|Memvalidasi Revisi<br>Sidang (P7)|Non-Interrupting<br>(Garis Putus-putus)|3 Hari Kerja sejak<br>submitted_at|Cek revision_cycles<br>(stage = SIDANG)<br>berstatus PENDING<br>yang melewati<br>sla_deadline_at. Kirim<br>reminder ke Dosen<br>Penguji agar publikasi<br>nilai KHS tidak<br>tertunda.|
|**TIMER-05**|Melaksanakan<br>Penelitian Skripsi (P5)|Early Warning +<br>Interrupting (2<br>Semester)|Peringatan: H-60,<br>H-30, H-14.<br>Batas Akhir: 2<br>Semester|1. Kirim peringatan<br>dini ke mahasiswa &<br>pembimbing saat<br>mendekati batas<br>waktu.<br>2. Jika waktu sekarang<br>>|



|**Kode Timer**|**Titik Aktivitas BPMN**<br>**To-Be**|**Tipe BPMN Timer**|**Ambang Waktu**<br>**(SLA)**|**Logika Aksi Otomatis**<br>**Sistem (Service Task)**|
|---|---|---|---|---|
|||||max_research_deadlin<br>e_at, ubah<br>project_status<br>menjadi<br>EXPIRED_CHANGE_TO<br>PIC dan paksa alur ke<br>Membatalkan dan<br>Mengganti Topik.|



## **6. Spesifikasi Algoritma Perhitungan Kontrak KPI (K1–K10)** 

Bagian ini merupakan kontrak perhitungan matematis yang wajib diimplementasikan secara persis oleh Backend Developer pada endpoint analitik KPI, sesuai dengan definisi operasional dan aturan batas pengukuran pada laporan Kelompok 8: 

|**ID & Nama KPI**|**Satuan & Arah**|**Rumus Algoritmik &**<br>**Sumber Kolom Database**|**Aturan Pencatatan & Batas**<br>**Pengukuran (Edge Cases)**|
|---|---|---|---|
|**K1 — Waktu Penyelesaian**<br>**Pengajuan Topik**|Hari Kerja<br>(Turun)|SUM(WorkingDays(topic_su<br>bmissions.submitted_at,<br>topic_submissions.decided_<br>at)) /<br>COUNT(siklus_memiliki_kep<br>utusan)|Setiap pengajuan dihitung 1<br>siklus. Jika ditolak lalu ajukan<br>ulang, dihitung siklus baru.<br>Waktu mahasiswa<br>memperbaiki draf sebelum<br>submit ulang tidak dihitung.|
|**K2 — Rata-rata Waktu**<br>**Validasi Bimbingan**|Hari Kerja<br>(Turun)|SUM(WorkingDays(guidance<br>_logs.submitted_at,<br>guidance_logs.first_decision<br>_at)) /<br>COUNT(log_tervalidasi)|Berakhir tepat pada<br>keputusan pertama dosen<br>(first_decision_at), baik<br>APPROVED maupun<br>NEEDS_REVISION. Perbaikan<br>ulang tidak memperpanjang<br>durasi awal.|
|**K3 — Tingkat Keberhasilan**<br>**Pengajuan Topik Pertama**|Persen %<br>(Naik)|(COUNT(topic_submissions<br>WHERE<br>submission_cycle_number =<br>1 AND final_decision_status<br>= 'APPROVED') /<br>COUNT(submission_cycle_nu<br>mber = 1)) * 100|Setiap mahasiswa hanya<br>dihitung 1 kali berdasarkan<br>pengajuan topik pertamanya<br>(cycle = 1). Pengajuan ulang<br>tidak mengubah penyebut<br>maupun pembilang.|
|**K4 — Waktu Tunggu Jadwal**<br>**Seminar Proposal**|Hari Kerja<br>(Turun)|SUM(WorkingDays(academic<br>_events.ready_to_schedule_<br>at,<br>academic_events.actual_exe<br>cuted_at)) /<br>COUNT(sempro_terlaksana)|Filter event_type =<br>'SEMPRO'. Titik awal bukan<br>saat klik daftar, melainkan<br>saat pendaftaran lengkap &<br>disetujui di Parallel Join<br>(ready_to_schedule_at).|
|**K5 — Tingkat Persetujuan**<br>**Revisi Proposal Validasi**<br>**Pertama**|Persen %<br>(Naik)|(COUNT(mahasiswa wajib<br>revisi sempro yang<br>APPROVED pada<br>cycle_number = 1) /<br>COUNT(seluruh mahasiswa|Hanya menghitung hasil<br>validasi atas paket revisi<br>pertama (cycle_number = 1).<br>Pengiriman ulang setelah<br>penolakan tidak mengubah|



|**ID & Nama KPI**|**Satuan & Arah**|**Rumus Algoritmik &**<br>**Sumber Kolom Database**|**Aturan Pencatatan & Batas**<br>**Pengukuran (Edge Cases)**|
|---|---|---|---|
|||wajib revisi sempro yang<br>divalidasi)) * 100|status validasi pertama.|
|**K6 — Rata-rata Jumlah**<br>**Siklus Revisi Proposal**|Siklus / Mhs<br>(Turun)|COUNT(seluruh baris<br>revision_cycles WHERE<br>revision_stage = 'SEMPRO') /<br>COUNT(DISTINCT mahasiswa<br>wajib revisi sempro)|1 siklus = 1 kali unggah paket<br>revisi dan 1 kali keputusan<br>pemeriksaan lengkap.<br>Mahasiswa yang lulus tanpa<br>revisi tidak masuk dalam<br>penyebut.|
|**K7 — Waktu Tunggu Sidang**<br>**Skripsi**|Hari Kerja<br>(Turun)|SUM(WorkingDays(academic<br>_events.ready_to_schedule_<br>at,<br>academic_events.actual_exe<br>cuted_at)) /<br>COUNT(sidang_terlaksana)|Filter event_type = 'SIDANG'.<br>Titik awal dimulai saat syarat<br>KRS SIAKAD & persetujuan<br>Dospem/Kaprodi lengkap di<br>Parallel Join<br>(ready_to_schedule_at).|
|**K8 — Tingkat Persetujuan**<br>**Revisi Sidang Validasi**<br>**Pertama**|Persen %<br>(Naik)|(COUNT(mahasiswa wajib<br>revisi sidang yang APPROVED<br>pada cycle_number = 1) /<br>COUNT(seluruh mahasiswa<br>wajib revisi sidang yang<br>divalidasi)) * 100|Filter revision_stage =<br>'SIDANG'. Unit penilaian<br>adalah hasil pemeriksaan<br>pertama pada paket revisi<br>siklus ke-1 (cycle_number =<br>1).|
|**K9 — Waktu Publikasi Nilai**<br>**ke KHS**|Hari Kerja<br>(Turun)|SUM(WorkingDays(siakad_st<br>udent_records.grade_establi<br>shed_at,<br>siakad_student_records.khs_<br>published_at)) /<br>COUNT(nilai_terpublikasi)|Titik awal adalah saat nilai<br>akhir resmi ditetapkan oleh<br>kalkulasi sistem<br>(grade_established_at), dan<br>titik akhir saat nilai tampil di<br>KHS (khs_published_at).|
|**K10 — Total Waktu**<br>**Penyelesaian Skripsi**|Hari Kalender<br>(Turun)|SUM(CalendarDays(thesis_pr<br>ojects.first_topic_submitted<br>_at,<br>siakad_student_records.khs_<br>published_at)) /<br>COUNT(mahasiswa_selesai_<br>khs)|Menggunakan Hari Kalender<br>penuh (termasuk akhir<br>pekan/libur). Titik awal<br>adalah pengajuan topik<br>pertama kali; penyebut<br>hanya mahasiswa yang<br>nilainya sudah tampil di KHS.|



## **7. Kebutuhan Non-Fungsional & Panduan Implementasi AI Agent** 

### **7.1 Kebutuhan Non-Fungsional (Non-Functional Requirements)** 

- **NFR-01 — Immutability Kolom Timestamp Audit & KPI:** Seluruh kolom timestamp yang menjadi dasar perhitungan KPI (submitted_at, first_decision_at, ready_to_schedule_at, actual_executed_at, grade_established_at, khs_published_at, first_topic_submitted_at) bersifat write-once (tidak boleh dioverwrite oleh operasi update biasa) dan wajib disimpan dalam zona waktu konsisten (Asia/Jakarta / WIB). 

- **NFR-02 — Keamanan Dokumen & Validasi Unggahan:** Seluruh unggahan berkas (Draft Proposal, Berkas Sempro, File Revisi, Naskah Skripsi Final) hanya menerima format PDF dengan ukuran maksimal 15 MB, disimpan menggunakan penamaan terstandar ([NIM]_[TAHAP]_[SIKLUS]_[TIMESTAMP].pdf). 

- **NFR-03 — Transaksional Database pada Parallel Join & Penjadwalan:** Eksekusi persetujuan terakhir yang memicu Parallel Join (+) serta alokasi ruangan/jadwal otomatis wajib dibungkus dalam Database Transaction (ACID) untuk mencegah bentrok ruangan (double-booking) pada jam yang sama. 

### **7.2 Instruksi Konteks untuk AI Coding Agent (Cursor / Windsurf / Copilot)** 

#### **PANDUAN PROMPTING BAGI FULLSTACK DEVELOPER SAAT MENGGUNAKAN AI AGENT:** 

1. Jadikan file PRD ini dan file schema.dbml (ERD 14 Tabel) sebagai konteks utama (@PRD dan @schema.dbml) sebelum meminta AI menulis kode. 

2. Saat membangun Backend API, instruksikan AI Agent untuk membuat State Transition Service terpusat agar aturan perpindahan project_status (Bab 3) dan pemicu otomatis timestamp KPI (Bab 6) tidak tersebar di banyak controller. 

3. Untuk fitur SIAKAD (cek 120 SKS, Dosen Wali otomatis, cek KRS Skripsi, dan publikasi KHS), buat modul Mock SIAKAD Service yang membaca/menulis ke tabel siakad_student_records sehingga seluruh alur integrasi BPMN To-Be dapat didemokan dan diuji secara end-to-end. 

4. Sediakan tombol 'Simulasi Trigger SLA Timer' pada dashboard Admin/Developer agar saat demo penilaian mata kuliah, eksekusi Boundary Timer (pengiriman reminder otomatis & batas 2 semester) dapat diuji secara instan tanpa harus menunggu berhari-hari. 

