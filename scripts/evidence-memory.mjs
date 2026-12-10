/**
 * R7：种植花朵 → 刷新 → 仍在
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
  await page.goto(`${base}/?at=alive&place=garden`, { waitUntil: "networkidle0", timeout: 30000 });
  await page.waitForSelector("[data-place='garden']");
  // 清空旧记忆
  await page.evaluate(() => localStorage.removeItem("lunara.worldMemory.v1"));
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector("[data-place='garden']");
  await page.click("[data-place='garden']", { offset: { x: 420, y: 480 } });
  await page.waitForFunction(() => Number(document.querySelector("[data-blooms]")?.getAttribute("data-blooms")) >= 1);
  const before = await page.$eval("[data-blooms]", (el) => el.getAttribute("data-blooms"));
  await page.screenshot({ path: "evidence/20260723-R7-planted.png", type: "png" });
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector("[data-place='garden']");
  await page.waitForFunction(() => Number(document.querySelector("[data-blooms]")?.getAttribute("data-blooms")) >= 1);
  const after = await page.$eval("[data-blooms]", (el) => el.getAttribute("data-blooms"));
  await page.screenshot({ path: "evidence/20260723-R7-persisted.png", type: "png" });
  console.log(`ok blooms before=${before} after=${after}`);
} finally {
  await browser.close();
}
