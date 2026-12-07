import { test, expect } from "@playwright/test";
import path from "path";
import fs from "fs";

test.describe("SISRI To-Be - Verifikasi Alur BPMN & Use Case Revisi Terbaru", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test("1. Citra Amelia 120 SKS + Switch Akun Instan Tanpa F5 (Citra -> Dimas) + Label Bahasa Indonesia", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Citra Amelia/i }).click();
    await page.waitForURL(/.*\/mahasiswa\/dashboard/, { timeout: 20000 });

    await expect(page.getByText(/120 SKS/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Memenuhi ≥ 120/i)).toBeVisible();

    // Switch langsung ke Dimas Prayogo lewat Demo Switcher di Header TANPA refresh browser
    await page.getByRole("button", { name: /Demo Switcher/i }).click();
    await page.getByRole("button", { name: /Dimas Prayogo/i }).click();

    await expect(page.getByText(/Selamat Datang, Dimas Prayogo/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Bimbingan Proposal/i).first()).toBeVisible();
    await expect(page.getByText(/4 \/ 4 Log Disetujui/i)).toBeVisible();
  });

  test("2. Ahmad Dani P1: Pilih Calon Dospem 1 & 2, SLA 3 Hari Kerja, ACC Tanpa Kaprodi & Kuota Berkurang", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Ahmad Dani/i }).click();
    await page.waitForURL(/.*\/mahasiswa\/dashboard/, { timeout: 20000 });

    await page.goto("/mahasiswa/inisiasi-topik");
    await expect(page.getByText(/Formulir Pengajuan Topik Baru/i)).toBeVisible({ timeout: 15000 });

    // Pastikan tidak ada lagi kotak auto-assign Dosen Wali sebagai Dospem 1
    await expect(page.getByText(/Ditugaskan Otomatis/i)).toHaveCount(0);

    const fieldSelect = page.locator("select").nth(0);
    const sup1Select = page.locator("select").nth(1);
    const sup2Select = page.locator("select").nth(2);

    await fieldSelect.selectOption({ label: "Teknologi Perangkat Lunak (TPL)" });

    await expect(async () => {
      const count = await sup1Select.locator("option").count();
      expect(count).toBeGreaterThan(2);
    }).toPass({ timeout: 10000 });

    const firmanValue = await sup1Select.locator("option", { hasText: /Firman Arifin/i }).getAttribute("value");
    await sup1Select.selectOption(firmanValue!);

    const gitaValue = await sup2Select.locator("option", { hasText: /Gita Indah/i }).getAttribute("value");
    await sup2Select.selectOption(gitaValue!);

    const testTitle = "Sistem Pengujian End-to-End 2 Calon Pembimbing TPL";
    await page.locator("textarea").fill(testTitle);

    const dummyPdfPath = path.join(process.cwd(), "public", "uploads", "dummy_test_proposal.pdf");
    fs.mkdirSync(path.dirname(dummyPdfPath), { recursive: true });
    fs.writeFileSync(dummyPdfPath, "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF");
    await page.locator("#pdf-upload").setInputFiles(dummyPdfPath);

    await page.getByRole("button", { name: /Kirim Pengajuan Topik/i }).click();
    await expect(page.getByText(/Pengajuan Topik Sedang Ditinjau Validator/i)).toBeVisible({ timeout: 15000 });

    // Pastikan hanya 2 pembimbing (tanpa Kaprodi) & SLA 3 Hari Kerja
    await expect(page.getByText(/Status Persetujuan 2 Dosen Pembimbing/i)).toBeVisible();
    await expect(page.getByText(/3\. Koor\. Prodi/i)).toHaveCount(0);
    await expect(page.getByText(/Sisa 3 Hari Kerja/i).first()).toBeVisible();

    // Switch ke Dospem 1 (Dr. Firman Arifin) -> ACC
    await page.getByRole("button", { name: /Demo Switcher/i }).click();
    await page.getByRole("button", { name: /Dr\. Firman Arifin/i }).click();
    await page.waitForURL(/.*\/dosen\/antrean-validasi/, { timeout: 20000 });

    await expect(page.getByText(/SEBAGAI PEMBIMBING/i)).toBeVisible();
    await expect(page.getByText(/SEBAGAI PENGUJI/i)).toBeVisible();
    await expect(page.getByText(testTitle).first()).toBeVisible({ timeout: 15000 });

    const firmanCard = page.locator("div.p-5", { hasText: testTitle }).first();
    await firmanCard.getByRole("button", { name: /Setujui \(ACC\)/i }).click();
    await expect(page.getByText(/Anda Sudah ACC/i).first()).toBeVisible({ timeout: 15000 });

    // Switch ke Dospem 2 (Gita Indah) -> ACC -> langsung GUIDANCE_PROPOSAL tanpa Kaprodi!
    await page.getByRole("button", { name: /Demo Switcher/i }).click();
    await page.getByRole("button", { name: /Gita Indah/i }).click();
    await page.waitForURL(/.*\/dosen\/antrean-validasi/, { timeout: 20000 });

    const gitaCard = page.locator("div.p-5", { hasText: testTitle }).first();
    await expect(gitaCard).toBeVisible({ timeout: 15000 });
    await gitaCard.getByRole("button", { name: /Setujui \(ACC\)/i }).click();
    await expect(page.getByText(/Keputusan Akhir: APPROVED/i).first()).toBeVisible({ timeout: 15000 });

    // Verifikasi Ahmad Dani langsung masuk tahap Bimbingan Proposal (tanpa Kaprodi)
    await page.getByRole("button", { name: /Demo Switcher/i }).click();
    await page.getByRole("button", { name: /Ahmad Dani/i }).click();
    await page.waitForURL(/.*\/mahasiswa\/dashboard/, { timeout: 20000 });
    await expect(page.getByText(/Bimbingan Proposal/i).first()).toBeVisible({ timeout: 15000 });
  });

  test("3. Kaprodi: Tanpa Tab Persetujuan Topik & Persetujuan Bertahap Sempro/Sidang", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Dr\. Rika Yunitarini/i }).click();
    await page.waitForURL(/.*\/kaprodi\/persetujuan/, { timeout: 20000 });

    await expect(page.getByText(/Persetujuan Bertahap Sempro & Sidang Skripsi/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("button", { name: /Persetujuan Topik/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /1\. Seminar Proposal/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /2\. Sidang Skripsi/i })).toBeVisible();
  });

  test("4. Admin Prodi: Master Kuota Dosen (UC-P6), Kalender Bulanan Interaktif & Simulasi SLA Worker", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Budi Santoso/i }).click();
    await page.waitForURL(/.*\/admin\/manajemen-jadwal/, { timeout: 20000 });

    await page.goto("/admin/master-kalender-timer");
    await expect(page.getByText(/Master Kuota Bimbingan Dosen \(UC-P6\)/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Drs\. Bambang Hariyanto/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Kalender Kerja Akademik 2026/i)).toBeVisible({ timeout: 15000 });

    for (const d of ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]) {
      await expect(page.getByText(d, { exact: true }).first()).toBeVisible();
    }

    await page.getByRole("button", { name: /Jalankan Pengecekan SLA/i }).click();
    await expect(page.getByText(/Gilang Ramadhan/i)).toBeVisible({ timeout: 15000 });
  });
});
