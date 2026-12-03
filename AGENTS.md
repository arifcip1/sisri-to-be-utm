# AGENTS.md — System Architecture & Business Rules Guardrails
# Project: Sistem Informasi Skripsi (SISRI) To-Be — Kelompok 8 Teknik Informatika UTM

## 1. PROJECT IDENTITY & CORE OBJECTIVE
You are building the **To-Be Thesis Information System (SISRI)** integrated with **SIAKAD** for Universitas Trunodjoyo Madura (Group 8).
Every line of code you write MUST strictly adhere to:
1. Database Schema: `docs/context/schema.dbml` (14 Tables — DO NOT invent, rename, or drop tables/columns).
2. REST API Contract: `docs/context/openapi_sisri_to_be-v2.yaml` (28 Endpoints — follow exact URL paths, HTTP methods, and error codes).
3. BPMN To-Be Automation, Pain Points (P1–P8), and KPI Contract Metrics (K1–K10).

## 2. STRICT STATE MACHINE RULES (`thesis_projects.project_status`)
Never allow a project to skip states. Enforce these exact state transitions in Backend Services and Frontend UI Guards:
1. `TOPIC_SUBMISSION`: Initial state after student passes SIAKAD eligibility (`>= 120 SKS` & mandatory courses passed, OR `is_mbkm_research_completed = true`).
2. `GUIDANCE_PROPOSAL`: Reached ONLY when `sup1_validation_status == APPROVED`, `sup2_validation_status == APPROVED`, AND `kaprodi_approval_status == APPROVED`.
3. `SEMPRO_REGISTERED`: Reached when student registers for Sempro. **GUARD**: Reject with `422 MIN_GUIDANCE_NOT_MET` if count of `guidance_logs` with `guidance_phase = 'PRE_SEMPRO'` and `validation_status = 'APPROVED'` is `< 4`.
4. `SEMPRO_REVISION`: Reached when Sempro result is `LULUS_BERSYARAT_REVISI`.
5. `RESEARCH_IN_PROGRESS`: Reached immediately if Sempro result is `LULUS_TANPA_REVISI`, OR when all examiners approve the Sempro revision package (`cycle_decision_status = 'APPROVED'`).
   Upon entering this state, automatically set:
   - `research_started_at = NOW()`
   - `min_defense_eligible_date = CURRENT_DATE + INTERVAL '2 months'`
   - `max_research_deadline_at = NOW() + INTERVAL '2 semesters'` (12 months)
6. `EXPIRED_CHANGE_TOPIC`: Interrupting state triggered if `NOW() > max_research_deadline_at` while still in `RESEARCH_IN_PROGRESS`. Locks all menus except "Cancel & Change Topic".
7. `DEFENSE_REGISTERED`: Reached when student registers for Thesis Defense (Sidang).
   **GUARDS**:
   - Both `research_validated_by_sup1_at` and `research_validated_by_sup2_at` MUST NOT be null.
   - `CURRENT_DATE >= min_defense_eligible_date` (otherwise reject with `422 DEFENSE_COOLDOWN_ACTIVE`).
   - `siakad_student_records.is_thesis_krs_taken == true` (otherwise reject with `422 KRS_THESIS_NOT_TAKEN`).
8. `DEFENSE_REVISION`: Reached when Defense result is `LULUS_BERSYARAT_REVISI`. (NOTE for P7: Do NOT build a pre-upload validation step; students upload revision packages directly in a single-door flow).
9. `COMPLETED_GRADED`: Final End Event reached when Kajur digitally signs the final grade and the system pushes it to SIAKAD KHS (`khs_published_at = NOW()`).

## 3. PARALLEL GATEWAY (+) & ACID AUTO-SCHEDULING RULES (P3 & P6)
- **Sempro Registration (`POST /events/sempro/register`)**: Splits into Branch 1 (System verifies `>= 4` approved logs & valid PDF) and Branch 2 (Parallel approval requests to Dospem 1, Dospem 2, and Kaprodi).
- **Defense Registration (`POST /events/defense/register`)**: Splits into Branch 1 (System automatically verifies `is_thesis_krs_taken = true` in SIAKAD & 2-month cooldown) and Branch 2 (Sequential-parallel approval: Dospem 1 & 2 approve first -> unlocks Kaprodi approval).
- **Parallel Join (+) Execution**: The moment the final required approval is saved AND Branch 1 is valid, execute inside a single **ACID Database Transaction**:
  1. Set `academic_events.ready_to_schedule_at = NOW()` (Start of KPI K4 / K7).
  2. Query `rooms` (`is_active = true`) and `users` (`role = 'DOSEN'`) to find a conflict-free time slot and assign examiners (`event_examiners`).
  3. Save `room_id`, `scheduled_start_at`, and `scheduled_end_at`.

## 4. BOUNDARY TIMER SLA RULES (NON-INTERRUPTING vs INTERRUPTING)
- **Working Days Calculation**: SLA deadlines (`sla_deadline_at`) MUST skip Saturdays, Sundays, and dates where `working_calendar.is_working_day == false`.
  - Topic Validation (`TIMER-01`): `+3 working days` from `submitted_at`.
  - Guidance Log Validation (`TIMER-02`): `+2 working days` from `submitted_at`.
  - Sempro & Defense Revision Validation (`TIMER-03` & `TIMER-05`): `+3 working days` from `submitted_at`.
- **Non-Interrupting Behavior**: When `NOW() > sla_deadline_at` for Timers 01, 02, 03, or 05, the background worker (`POST /system/timers/trigger-check`) inserts a record into `sla_reminders` and sends a reminder notification. **NEVER cancel or delete the pending task**.
- **Interrupting Behavior (Timer P5)**: When `NOW() > max_research_deadline_at`, automatically transition `thesis_projects.project_status = 'EXPIRED_CHANGE_TOPIC'`.

## 5. IMMUTABLE KPI TIMESTAMP CONTRACT (K1–K10)
1. **Write-Once Rule for K2 (`guidance_logs.first_decision_at`)**: When a lecturer validates a guidance log (`APPROVED` or `NEEDS_REVISION`), set `first_decision_at = NOW()` **ONLY IF `first_decision_at IS NULL`**. Never overwrite it on subsequent edits.
2. **Write-Once Rule for K10 (`thesis_projects.first_topic_submitted_at`)**: Set when the student submits their very first topic (`submission_cycle_number = 1`). Even if the topic is rejected or expires after 2 semesters (`EXPIRED_CHANGE_TOPIC`), **NEVER reset `first_topic_submitted_at`**.
3. **Cycle Tracking for K3, K5, K6, K8**:
   - Never overwrite a rejected `topic_submissions` or `revision_cycles` row. Always insert a NEW row with `submission_cycle_number + 1` or `cycle_number + 1`.
   - K3 evaluates `submission_cycle_number == 1`. K5 & K8 evaluate `cycle_number == 1`. K6 counts total `revision_cycles` per student in Sempro.
4. **Unit Distinction**: K1, K2, K4, K7, and K9 MUST be calculated in **Working Days** (using `working_calendar`). K10 MUST be calculated in **Full Calendar Days** (`khs_published_at - first_topic_submitted_at`).

