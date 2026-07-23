/**
 * R5：进入区域并返回
 * 用法: node scripts/evidence-explore.mjs <baseUrl>
 */
import puppeteer from "puppeteer-core";

const chromePath =
  process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const base = process.argv[2] || "http://localhost:3000";

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  args: ["--hide-scrollbars", "--window-size=1280,800"],
  defaultViewport: { width: 1280, height: 800 },
});

try {
  const page = await browser.newPage();
  await page.goto(`${base}/?at=alive`, { waitUntil: "networkidle0", timeout: 30000 });
  await page.waitForSelector("[data-ways-toggle]");
  await page.click("[data-ways-toggle]");
  await page.waitForSelector("[data-portal='garden']");
  await page.click("[data-portal='garden']");
  await page.waitForSelector("[data-place='garden']");
  await page.screenshot({ path: "evidence/20260723-R5-garden.png", type: "png" });
  await page.click("[data-home='true']");
  await page.waitForSelector("[data-place='home']");
  await page.click("[data-portal='tide']");
  await page.waitForSelector("[data-place='tide']");
  await page.screenshot({ path: "evidence/20260723-R5-tide.png", type: "png" });
  await page.click("[data-home='true']");
  await page.waitForSelector("[data-place='home']");
  await page.screenshot({ path: "evidence/20260723-R5-home.png", type: "png" });
  console.log("ok garden + tide + home");
} finally {
  await browser.close();
}
