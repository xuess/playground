/**
 * 点击芽芽并截图（R4 Presence 验收）
 * 用法: node scripts/evidence-click-yaya.mjs <baseUrl> <outfile>
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import puppeteer from "puppeteer-core";

const chromePath =
  process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const base = process.argv[2] || "http://localhost:3000";
const outfile = process.argv[3] || "evidence/yaya-call.png";

await mkdir(path.dirname(outfile), { recursive: true });

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  args: ["--hide-scrollbars", "--window-size=1280,800"],
  defaultViewport: { width: 1280, height: 800 },
});

try {
  const page = await browser.newPage();
  await page.goto(`${base}/?at=alive`, { waitUntil: "networkidle0", timeout: 30000 });
  await page.waitForFunction(
    () => document.querySelector("[data-phase='alive']"),
    { timeout: 15000 },
  );
  await page.waitForSelector("[data-yaya='true']");
  await new Promise((r) => setTimeout(r, 900));
  await page.click("[data-yaya='true']");
  await page.waitForFunction(
    () => document.querySelector("[data-mood='happy'], [data-mood='listening']"),
    { timeout: 5000 },
  );
  await new Promise((r) => setTimeout(r, 700));
  const mood = await page.$eval("[data-mood]", (el) => el.getAttribute("data-mood"));
  const text = await page.$eval("[aria-live='polite']", (el) => el.textContent || "");
  await page.screenshot({ path: outfile, type: "png" });
  console.log(`ok mood=${mood} text=${JSON.stringify(text)} -> ${outfile}`);
} finally {
  await browser.close();
}
