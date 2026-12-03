import { test, expect } from "@playwright/test";

test.describe("SISRI To-Be - E2E Testing Autentikasi & Navigasi", () => {
  test.beforeEach(async ({ page }) => {
    // Pastikan resolusi desktop agar seluruh navigasi dan kartu terlihat sempurna
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/login");
    await page.waitForLoadState("domcontentloaded");
  });

  test("1. Halaman Login menampilkan branding UTM dan Quick Login Switcher", async ({ page }) => {
    // Verifikasi branding sistem
    await expect(page).toHaveTitle(/SISRI/i);
    await expect(page.getByText(/Sistem Informasi Skripsi \(SISRI\) To-Be/i).first()).toBeVisible();
    await expect(page.getByText(/Universitas Trunojoyo Madura/i).first()).toBeVisible();

    // Verifikasi input login
    await expect(page.getByPlaceholder(/Contoh: 210411100001/i)).toBeVisible();
    await expect(page.getByPlaceholder(/password123/i)).toBeVisible();

    // Verifikasi Quick Demo Switcher tersedia
    await expect(page.getByText(/Quick-Login Demo Switcher/i).first()).toBeVisible();
  });

  test("2. Mahasiswa dapat login manual dan masuk ke Dashboard Mahasiswa", async ({ page }) => {
    // Login manual sebagai Ahmad Dani
    await page.fill('input[type="text"]', "210411100001");
    await page.fill('input[type="password"]', "password123");
    await page.getByRole("button", { name: /Masuk Sekarang/i }).click();

    // Verifikasi redirect ke Dashboard
    await expect(page).toHaveURL(/.*\/mahasiswa\/dashboard/, { timeout: 20000 });

    // Verifikasi konten Dashboard Mahasiswa
    await expect(page.getByText(/Selamat Datang/i).first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/210411100001/i).first()).toBeVisible();
    await expect(page.getByText(/Progres Tahapan Skripsi/i)).toBeVisible();
    await expect(page.getByText(/Total SKS Ditempuh/i)).toBeVisible();
  });

  test("3. Dosen dapat login via 1-Click Demo Switcher ke Pusat Antrean Validasi", async ({ page }) => {
    // Gunakan 1-Click Demo Switcher untuk Dosen (Drs. Bambang Hariyanto)
    const dosenBtn = page.getByRole("button", { name: /Drs\. Bambang Hariyanto/i });
    await expect(dosenBtn).toBeVisible();
    await dosenBtn.click();

    // Verifikasi URL dialihkan ke Antrean Validasi Dosen
    await expect(page).toHaveURL(/.*\/dosen\/antrean-validasi/, { timeout: 20000 });

    // Verifikasi header dan tab antrean aksi dosen
    await expect(page.getByText(/Antrean Validasi Dosen/i).first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("button", { name: /Validasi Topik/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Log Bimbingan/i })).toBeVisible();
  });

  test("4. Kajur dapat login via 1-Click Demo Switcher ke Pengesahan KHS SIAKAD", async ({ page }) => {
    // Gunakan 1-Click Demo Switcher untuk Kajur (Prof. Achmad Jauhari)
    const kajurBtn = page.getByRole("button", { name: /Prof\. Achmad Jauhari/i });
    await expect(kajurBtn).toBeVisible();
    await kajurBtn.click();

    // Verifikasi URL dialihkan ke Pengesahan KHS
    await expect(page).toHaveURL(/.*\/kajur\/pengesahan-khs/, { timeout: 20000 });

    // Verifikasi header pengesahan KHS
    await expect(page.getByText(/Pengesahan Digital KHS oleh Ketua Jurusan/i).first()).toBeVisible({ timeout: 15000 });
  });
});
