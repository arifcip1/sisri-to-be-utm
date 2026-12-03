import { test, expect } from "@playwright/test";
import path from "path";
import fs from "fs";

test.describe("SISRI To-Be - Verifikasi 16 Poin Perbaikan End-to-End", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test("1. Citra Amelia 120 SKS + Switch Akun Instan Tanpa F5 (Citra -> Dimas) + Label Bahasa Indonesia", async ({ page }) => {
    // 1. Login Citra Amelia -> pastikan 120 SKS (Poin 1 Opsi B)
    await page.goto("/login");
    await page.getByRole("button", { name: /Citra Amelia/i }).click();
    await page.waitForURL(/.*\/mahasiswa\/dashboard/, { timeout: 20000 });

    await expect(page.getByText(/120 SKS/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Memenuhi ≥ 120/i)).toBeVisible();

    // 2. Switch langsung ke Dimas Prayogo lewat Demo Switcher di Header TANPA refresh browser! (Poin 2)
    await page.getByRole("button", { name: /Demo Switcher/i }).click();
    await page.getByRole("button", { name: /Dimas Prayogo/i }).click();

    // Tanpa reload, layar harus langsung menampilkan data Dimas Prayogo & status Bahasa Indonesia "Bimbingan Proposal" (Poin 4)
    await expect(page.getByText(/Selamat Datang, Dimas Prayogo/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Bimbingan Proposal/i).first()).toBeVisible();
    await expect(page.getByText(/4 \/ 4 Log Disetujui/i)).toBeVisible();
  });

  test("2. Ahmad Dani P1: SLA 3 Hari Kerja (bukan 4 Hari 23 Jam) + Portal Dosen Pembimbing & Penguji", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Ahmad Dani/i }).click();
    await page.waitForURL(/.*\/mahasiswa\/dashboard/, { timeout: 20000 });

    await page.goto("/mahasiswa/inisiasi-topik");
    await expect(page.getByText(/Formulir Pengajuan Topik Baru/i)).toBeVisible({ timeout: 15000 });

    const fieldSelect = page.locator("select").first();
    const lecturerSelect = page.locator("select").nth(1);
    await fieldSelect.selectOption({ label: "Teknologi Perangkat Lunak (TPL)" });

    await expect(async () => {
      const count = await lecturerSelect.locator("option").count();
      expect(count).toBeGreaterThan(1);
    }).toPass({ timeout: 10000 });

    const gitaValue = await lecturerSelect.locator("option", { hasText: /Gita Indah/i }).getAttribute("value");
    await lecturerSelect.selectOption(gitaValue!);

    const testTitle = "Sistem Pengujian End-to-End SLA 3 Hari Kerja TPL";
    await page.locator("textarea").fill(testTitle);

    const dummyPdfPath = path.join(process.cwd(), "public", "uploads", "dummy_test_proposal.pdf");
    fs.mkdirSync(path.dirname(dummyPdfPath), { recursive: true });
    fs.writeFileSync(dummyPdfPath, "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF");
    await page.locator("#pdf-upload").setInputFiles(dummyPdfPath);

    await page.getByRole("button", { name: /Kirim Pengajuan Topik/i }).click();
    await expect(page.getByText(/Pengajuan Topik Sedang Ditinjau Validator/i)).toBeVisible({ timeout: 15000 });

    // Pastikan SLA tertulis "Sisa 3 Hari Kerja" (BUKAN "4 Hari 23 Jam") (Poin 3)
    await expect(page.getByText(/Sisa 3 Hari Kerja/i).first()).toBeVisible();

    // Switch via Demo Switcher ke Dr. Firman Arifin (Dosen) -> pastikan menu Pembimbing & Penguji terpisah (Poin 5)
    await page.getByRole("button", { name: /Demo Switcher/i }).click();
    await page.getByRole("button", { name: /Dr\. Firman Arifin/i }).click();
    await page.waitForURL(/.*\/dosen\/antrean-validasi/, { timeout: 20000 });

    await expect(page.getByText(/SEBAGAI PEMBIMBING/i)).toBeVisible();
    await expect(page.getByText(/SEBAGAI PENGUJI/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Jadwal & Hasil Ujian/i })).toBeVisible();
    await expect(page.getByText(testTitle).first()).toBeVisible({ timeout: 15000 });
  });

  test("3. Admin Prodi: Simulasi SLA Worker mendeteksi Gilang Ramadhan (>2 Sem) & Kalender Bulanan Interaktif", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Budi Santoso/i }).click();
    await page.waitForURL(/.*\/admin\/manajemen-jadwal/, { timeout: 20000 });

    await page.goto("/admin/master-kalender-timer");
    await expect(page.getByText(/Kalender Kerja Akademik 2026/i)).toBeVisible({ timeout: 15000 });

    // Verifikasi grid kalender 7 hari (Min-Sab) tampil (Poin 15)
    for (const d of ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]) {
      await expect(page.getByText(d, { exact: true }).first()).toBeVisible();
    }

    // Klik Jalankan Pengecekan SLA -> Gilang Ramadhan harus terdeteksi kedaluwarsa (Poin 14)
    await page.getByRole("button", { name: /Jalankan Pengecekan SLA/i }).click();
    await expect(page.getByText(/Gilang Ramadhan/i)).toBeVisible({ timeout: 15000 });
  });
});
