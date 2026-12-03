import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";

async function capture() {
  const outputDir = path.join(process.cwd(), "public", "screenshots");
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log("📸 1. Capturing /login...");
  await page.goto("http://localhost:3000/login");
  await page.waitForLoadState("domcontentloaded");
  await page.screenshot({ path: path.join(outputDir, "01-login.png"), fullPage: true });

  console.log("📸 2. Logging in as Mahasiswa Ahmad Dani...");
  await page.getByRole("button", { name: /Ahmad Dani/i }).click();
  await page.waitForURL("**/mahasiswa/dashboard", { timeout: 15000 });
  await page.waitForSelector("text=Progres Tahapan Skripsi", { timeout: 15000 });
  await page.screenshot({ path: path.join(outputDir, "02-mahasiswa-dashboard.png"), fullPage: true });

  console.log("📸 3. Capturing /mahasiswa/bimbingan...");
  await page.goto("http://localhost:3000/mahasiswa/bimbingan");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outputDir, "03-mahasiswa-bimbingan.png"), fullPage: true });

  console.log("📸 4. Logging in as Dospem Drs. Bambang Hariyanto...");
  await page.goto("http://localhost:3000/login");
  await page.getByRole("button", { name: /Drs\. Bambang Hariyanto/i }).click();
  await page.waitForURL("**/dosen/antrean-validasi", { timeout: 15000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outputDir, "04-dosen-antrean.png"), fullPage: true });

  console.log("📸 5. Logging in as Kaprodi Dr. Rika Yunitarini (Dashboard KPI)...");
  await page.goto("http://localhost:3000/login");
  await page.getByRole("button", { name: /Dr\. Rika Yunitarini/i }).click();
  await page.waitForURL("**/kaprodi/persetujuan", { timeout: 15000 });
  await page.goto("http://localhost:3000/kaprodi/dashboard-kpi");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outputDir, "05-kaprodi-kpi.png"), fullPage: true });

  await browser.close();
  console.log("✅ All screenshots saved to public/screenshots/");
}

capture().catch((err) => {
  console.error("Error capturing:", err);
  process.exit(1);
});

