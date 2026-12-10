/**
 * R3 浏览器验收截图：用本机 Chrome 打开本地页并等待水合后再拍。
 * 用法: node scripts/evidence-shot.mjs <url> <outfile> [waitMs]
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import puppeteer from "puppeteer-core";

const chromePath =
  process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const url = process.argv[2];
const outfile = process.argv[3];
const waitMs = Number(process.argv[4] || 800);

if (!url || !outfile) {
  console.error("用法: node scripts/evidence-shot.mjs <url> <outfile> [waitMs]");
  process.exit(1);
}

await mkdir(path.dirname(outfile), { recursive: true });

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  args: ["--hide-scrollbars", "--window-size=1280,800"],
  defaultViewport: { width: 1280, height: 800 },
});

try {
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "networkidle0", timeout: 30000 });
  await page.waitForFunction(
    () => {
      const el = document.querySelector("[data-phase]");
      return el && el.getAttribute("data-phase") !== "boot";
    },
    { timeout: 15000 },
  );
  if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
  const phase = await page.$eval("[data-phase]", (el) => el.getAttribute("data-phase"));
  await page.screenshot({ path: outfile, type: "png" });
  console.log(`ok phase=${phase} -> ${outfile}`);
} finally {
  await browser.close();
}
