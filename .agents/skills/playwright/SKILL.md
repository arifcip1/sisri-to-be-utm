---
name: playwright
description: Panduan dan standar pembuatan, eksekusi, serta debugging automated browser testing & E2E testing menggunakan Playwright pada aplikasi web Next.js.
---

# Playwright Browser Automation & E2E Testing Skill

Panduan ini mengatur cara menulis, menjalankan, dan melakukan debugging tes End-to-End (E2E) otomatis menggunakan **Playwright** untuk memvalidasi alur antarmuka dan integrasi sistem.

---

## 1. Setup & Instalasi pada Proyek

Jika Playwright belum terpasang pada proyek, jalankan instalasi dependency:

```bash
npm install -D @playwright/test
npx playwright install --with-deps chromium
```

File konfigurasi standar (`playwright.config.ts`) di root proyek:

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});
```

---

## 2. Prinsip Utama Penulisan Tes Playwright

1. **Gunakan User-Facing Locators (Prinsip Aksesibilitas)**:
   - Prioritaskan `page.getByRole(...)` (misal: `button`, `heading`, `link`).
   - Prioritaskan `page.getByLabel(...)` untuk form input.
   - Prioritaskan `page.getByText(...)` untuk teks konfirmasi.
   - Hindari CSS selector yang rapuh (seperti `.btn-primary` atau `div > div > span`).

2. **Gunakan Web-First Assertions**:
   - Selalu gunakan `await expect(...)` yang memiliki auto-retry bawaan:
     ```typescript
     await expect(page.getByRole('button', { name: 'Daftar' })).toBeVisible();
     await expect(page.getByText('Status: APPROVED')).toBeVisible();
     ```
   - **Jangan gunakan `page.waitForTimeout(5000)` manual** karena membuat tes lambat dan tidak stabil (*flaky*).

3. **Isolasi State & Autentikasi**:
   - Manfaatkan cookie atau `localStorage` injection untuk login instan tanpa harus mengulang formulir login di setiap tes.

---

## 3. Contoh Penulisan Skenario Tes (E2E)

### Skenario: Login Mahasiswa & Navigasi ke Modul Bimbingan

```typescript
// tests/e2e/mahasiswa-bimbingan.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Portal Bimbingan Mahasiswa', () => {
  test('Mahasiswa dapat login dan melihat kuota bimbingan', async ({ page }) => {
    // 1. Kunjungi halaman login
    await page.goto('/login');

    // 2. Klik demo login Mahasiswa D (Dimas Prayogo)
    await page.getByRole('button', { name: /Dimas Prayogo/i }).click();

    // 3. Verifikasi dialihkan ke dashboard mahasiswa
    await expect(page).toHaveURL(/.*mahasiswa\/dashboard/);
    await expect(page.getByRole('heading', { name: /Selamat Datang/i })).toBeVisible();

    // 4. Buka halaman Buku Bimbingan
    await page.getByRole('link', { name: /Buku Bimbingan/i }).click();
    await expect(page).toHaveURL(/.*mahasiswa\/bimbingan/);

    // 5. Verifikasi komponen kuota bimbingan tampil 4/4 ACC
    await expect(page.getByText(/4 dari 4 Sesi Disetujui/i)).toBeVisible();
    await expect(page.getByText(/Syarat Sempro Terpenuhi/i)).toBeVisible();
  });
});
```

---

## 4. Perintah Eksekusi Playwright

| Perintah | Deskripsi |
| :--- | :--- |
| `npx playwright test` | Menjalankan seluruh tes dalam mode *headless* (tanpa membuka jendela browser). |
| `npx playwright test --ui` | Menjalankan Playwright Interactive UI Mode (ada tombol Play, time-travel debugging). |
| `npx playwright test --headed` | Menjalankan tes dengan jendela browser Chrome terbuka. |
| `npx playwright test tests/e2e/login.spec.ts` | Menjalankan satu file tes spesifik. |
| `npx playwright show-report` | Membuka laporan HTML hasil tes lengkap beserta screenshot/rekaman video jika gagal. |
| `npx playwright codegen http://localhost:3000` | Membuka perekam otomatis (klik-klik di web langsung jadi kode tes Playwright). |

