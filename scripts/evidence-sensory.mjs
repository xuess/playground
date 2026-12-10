/**
 * R8：进入花园仪式 + 触摸开花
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
  await page.waitForSelector("[data-transit='true']");
  await page.screenshot({ path: "evidence/20260723-R8-enter.png", type: "png" });
  await page.waitForSelector("[data-place='garden']", { timeout: 5000 });
  await page.click("[data-place='garden']", { offset: { x: 500, y: 500 } });
  await page.waitForFunction(() => Number(document.querySelector("[data-blooms]")?.getAttribute("data-blooms")) >= 1);
  await page.screenshot({ path: "evidence/20260723-R8-bloom.png", type: "png" });
  await page.click("[data-home='true']");
  await page.waitForSelector("[data-transit='true']");
  await page.screenshot({ path: "evidence/20260723-R8-leave.png", type: "png" });
  await page.waitForSelector("[data-place='home']", { timeout: 5000 });
  console.log("ok enter -> bloom -> leave");
} finally {
  await browser.close();
}
