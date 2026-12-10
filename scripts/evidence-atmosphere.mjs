/**
 * R6：点击月亮切换昼夜并截图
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
  await page.waitForSelector("[data-atmosphere='night']");
  await page.screenshot({ path: "evidence/20260723-R6-night.png", type: "png" });
  await page.click("[data-moon='true']");
  await page.waitForSelector("[data-atmosphere='dawn']");
  await page.screenshot({ path: "evidence/20260723-R6-dawn.png", type: "png" });
  await page.click("[data-moon='true']");
  await page.waitForSelector("[data-atmosphere='day']");
  await page.screenshot({ path: "evidence/20260723-R6-day.png", type: "png" });
  console.log("ok night -> dawn -> day");
} finally {
  await browser.close();
}
