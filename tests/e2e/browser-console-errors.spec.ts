import { test, expect } from "@playwright/test";

test.describe("SISRI To-Be - Browser Error & Hydration Check (All Pages)", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  // Helper to filter out third-party/browser noise
  const filterErrors = (errors: string[]) =>
    errors.filter(
      (err) =>
        !err.includes("favicon") &&
        !err.includes("downloadable font") &&
        !err.includes("chrome-extension")
    );

  test("1. Memastikan 0 Error pada Halaman Publik & Login", async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");

    await page.goto("/login");
    await page.waitForLoadState("domcontentloaded");

    expect(pageErrors).toEqual([]);
    expect(filterErrors(consoleErrors)).toEqual([]);
  });

  test("2. Memastikan 0 Error pada Mahasiswa: Dashboard, Inisiasi Topik, & Bimbingan", async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // Login via 1-click button Ahmad Dani
    await page.goto("/login");
    await page.getByRole("button", { name: /Ahmad Dani/i }).click();
    await page.waitForURL(/.*\/mahasiswa\/dashboard/, { timeout: 30000 });

    const routes = [
      "/mahasiswa/dashboard",
      "/mahasiswa/inisiasi-topik",
      "/mahasiswa/bimbingan",
    ];

    for (const r of routes) {
      await page.goto(r);
      await page.waitForLoadState("domcontentloaded");
    }

    expect(pageErrors).toEqual([]);
    expect(filterErrors(consoleErrors)).toEqual([]);
  });

  test("3. Memastikan 0 Error pada Mahasiswa: Sempro, Riset, & Sidang", async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/login");
    await page.getByRole("button", { name: /Ahmad Dani/i }).click();
    await page.waitForURL(/.*\/mahasiswa\/dashboard/, { timeout: 30000 });

    const routes = [
      "/mahasiswa/sempro",
      "/mahasiswa/riset-monitoring",
      "/mahasiswa/sidang",
    ];

    for (const r of routes) {
      await page.goto(r);
      await page.waitForLoadState("domcontentloaded");
    }

    expect(pageErrors).toEqual([]);
    expect(filterErrors(consoleErrors)).toEqual([]);
  });

  test("4. Memastikan 0 Error pada Mahasiswa: Revisi & KHS", async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/login");
    await page.getByRole("button", { name: /Ahmad Dani/i }).click();
    await page.waitForURL(/.*\/mahasiswa\/dashboard/, { timeout: 30000 });

    const routes = [
      "/mahasiswa/revisi-sempro",
      "/mahasiswa/revisi-sidang",
      "/mahasiswa/khs-nilai",
    ];

    for (const r of routes) {
      await page.goto(r);
      await page.waitForLoadState("domcontentloaded");
    }

    expect(pageErrors).toEqual([]);
    expect(filterErrors(consoleErrors)).toEqual([]);
  });

  test("5. Memastikan 0 Error pada Antarmuka Dosen (Antrean, Validasi Revisi, Penilaian)", async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/login");
    await page.getByRole("button", { name: /Drs\. Bambang Hariyanto/i }).click();
    await page.waitForURL(/.*\/dosen\/antrean-validasi/, { timeout: 30000 });

    const routes = [
      "/dosen/antrean-validasi",
      "/dosen/validasi-revisi",
      "/dosen/penilaian-sidang",
    ];

    for (const r of routes) {
      await page.goto(r);
      await page.waitForLoadState("domcontentloaded");
    }

    expect(pageErrors).toEqual([]);
    expect(filterErrors(consoleErrors)).toEqual([]);
  });

  test("6. Memastikan 0 Error pada Antarmuka Kaprodi & Kajur", async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // Kaprodi
    await page.goto("/login");
    await page.getByRole("button", { name: /Dr\. Rika Yunitarini/i }).click();
    await page.waitForURL(/.*\/kaprodi\/persetujuan/, { timeout: 30000 });

    await page.goto("/kaprodi/persetujuan");
    await page.waitForLoadState("domcontentloaded");
    await page.goto("/kaprodi/dashboard-kpi");
    await page.waitForLoadState("domcontentloaded");

    // Kajur
    await page.goto("/login");
    await page.getByRole("button", { name: /Prof\. Achmad Jauhari/i }).click();
    await page.waitForURL(/.*\/kajur\/pengesahan-khs/, { timeout: 30000 });

    await page.goto("/kajur/pengesahan-khs");
    await page.waitForLoadState("domcontentloaded");

    expect(pageErrors).toEqual([]);
    expect(filterErrors(consoleErrors)).toEqual([]);
  });

  test("7. Memastikan 0 Error pada Antarmuka Admin Prodi (Jadwal & Master Kalender Timer)", async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // Admin Prodi
    await page.goto("/login");
    await page.getByRole("button", { name: /Budi Santoso/i }).click();
    await page.waitForURL(/.*\/admin\/manajemen-jadwal/, { timeout: 30000 });

    await page.goto("/admin/manajemen-jadwal");
    await page.waitForLoadState("domcontentloaded");
    await page.goto("/admin/master-kalender-timer");
    await page.waitForLoadState("domcontentloaded");

    expect(pageErrors).toEqual([]);
    expect(filterErrors(consoleErrors)).toEqual([]);
  });
});
