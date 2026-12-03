# Master Design System: SISRI To-Be UTM (Kelompok 8)

> Generated via `ui-ux-pro-max` skill & aligned with `rancang/Suplemen_Kontrak_UI_Wireframe_Sitemap_SISRI_Kelompok_8.md`.

## 1. Visual Direction & Style
- **Style:** Data-Dense Academic & Operational Dashboard (`density: 8/10`)
- **Keywords:** Multi-role workflow portal, SLA countdown badges, Parallel Gateway (+) live tracker, KPI K1–K10 analytics cards, clean tables, high contrast, institutional academic integrity (Universitas Trunojoyo Madura).
- **Mode Support:** Light Mode (Default, high-legibility `#F8FAFC` canvas with `#FFFFFF` cards) & Dark Mode support.

## 2. Color Tokens (Academic Navy & Amber SLA Accents)
| Role | Hex | CSS Variable | Usage in SISRI To-Be |
|------|-----|--------------|----------------------|
| **Primary** | `#1E40AF` | `--color-primary` | Active navigation, Primary CTA buttons, Parallel Join (+) active node, UTM Academic Navy |
| **On Primary** | `#FFFFFF` | `--color-on-primary` | Text/icons on primary buttons |
| **Secondary** | `#3B82F6` | `--color-secondary` | Progress bars (`GuidanceQuotaCard` X/4), secondary badges, chart series |
| **Accent / Warning SLA** | `#D97706` | `--color-accent` | SLA Countdown Warning (`<= 24 jam kerja`), H-60/H-30/H-14 Early Warning Banner |
| **Success / Approved** | `#16A34A` | `--color-success` | `APPROVED` status, SLA met, KPI positive trend (`DOWN_GOOD` / `UP_GOOD`) |
| **Destructive / Expired** | `#DC2626` | `--color-destructive` | SLA Breached (`NOW() > sla_deadline_at`), `EXPIRED_CHANGE_TOPIC` (2 Semesters passed), `REJECTED` |
| **Background** | `#F8FAFC` | `--color-background` | Main app shell background |
| **Card** | `#FFFFFF` | `--color-card` | Cards, Modals (`RevisionRubricModal`), Tables, Stepper container |
| **Foreground** | `#0F172A` | `--color-foreground` | Primary body & heading text |
| **Muted** | `#F1F5F9` | `--color-muted` | Locked/Disabled state (`project_status` guard), table headers |
| **Muted Foreground** | `#475569` | `--color-muted-foreground` | Secondary labels, timestamps, NIM/NIP metadata |
| **Border** | `#E2E8F0` | `--color-border` | Card borders, table dividers, stepper connectors |

## 3. Typography
- **UI & Body Font:** `Plus Jakarta Sans` / `Inter` / `Fira Sans` (Clean, modern sans-serif for forms, tables, and academic titles)
- **Monospace / Metrics / Timestamps / SLA Countdown:** `Fira Code` / `JetBrains Mono` (Used for KPI numbers K1–K10, NIM/NIP, SLA countdown timers, and timestamps)

## 4. 6 Mandatory Custom UI Components (From Tahap 4 UI Contract)
1. **`<SlaTimerBadge />`**:
   - Completed: Neutral/Green badge `Selesai dalam X.X Hari Kerja`
   - Safe (`> 24h` working time left): Blue/Emerald badge `Sisa SLA: X Hari Y Jam Kerja`
   - Warning (`<= 24h` working time left): Amber pulsing badge `Segera Berakhir: X Jam Kerja`
   - Overdue (`NOW() > sla_deadline_at`): Red badge `Melewati SLA (+X Hari Kerja) — Reminder Terkirim (Non-Interrupting)`
2. **`<ParallelApprovalTracker />`**:
   - Two-column visual split showing **Cabang Paralel 1 (Verifikasi Sistem: SKS/4 Log/KRS SIAKAD/Jeda 2 Bulan)** and **Cabang Paralel 2 (Persetujuan Aktor: Dospem 1, Dospem 2, Kaprodi)** converging into **Status Parallel Join (+) & Auto-Scheduling**.
3. **`<RevisionRubricModal />`**:
   - 4 mandatory checkboxes (`kesesuaian_rumusan_masalah`, `kelengkapan_metodologi_dan_dataset`, `tata_tulis_dan_sitasi_jurnal`, `perbaikan_sesuai_berita_acara`). The **Setujui Revisi (ACC)** button is strictly disabled unless all 4 checkboxes are checked.
4. **`<GuidanceQuotaCard />`**:
   - Progress bar `Log Bimbingan Disetujui: X dari minimal 4 sesi` with lock tooltip when `X < 4`.
5. **`<ResearchDeadlineBanner />`**:
   - Displays `research_started_at`, `min_defense_eligible_date` (+2 months cooldown), and countdown to `max_research_deadline_at` (+2 semesters). Renders a permanent red lock banner with **"Batalkan Topik Lama & Ajukan Topik Baru"** when status is `EXPIRED_CHANGE_TOPIC`.
6. **`<KpiContractDashboard />`**:
   - 2x5 grid of the 10 KPI Contract Cards (`K1`–`K10`) with exact units (`Hari Kerja`, `Persen %`, `Siklus/Mhs`, `Hari Kalender`), trend direction badges, Pain Point tags (`P1`–`P8`), and Recharts comparison visualizations.

## 5. UX & Accessibility Guardrails (`ui-ux-pro-max`)
- Use Lucide SVG icons (never raw emojis as structural UI icons).
- Minimum contrast ratio 4.5:1 for all text and status badges.
- Disabled buttons caused by State Machine guards must always show a clear explanation/reason in a helper banner or tooltip (e.g., why Sempro or Sidang registration is locked).
- Quick-Login Demo Switcher on `/login` and top bar to allow seamless switching between Mahasiswa (A/B/C/D/E), Dosen (Pembimbing 1/2/Penguji), Kaprodi, Kajur, and Admin Prodi during live evaluation demos.

