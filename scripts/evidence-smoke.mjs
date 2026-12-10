/**
 * 全路径浏览器冒烟：入岛 alive → 跟芽芽走 → 花园种花 → 回家 → 叫芽芽 → 画室入口可见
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

const log = [];

try {
  const page = await browser.newPage();
  // 1) 完整入岛（不 freeze）
  await page.goto(base, { waitUntil: "networkidle0", timeout: 30000 });
  await page.waitForSelector("[data-phase='alive']", { timeout: 12000 });
  log.push("alive");
  await page.screenshot({ path: "evidence/20260723-smoke-01-alive.png", type: "png" });

  // 2) 叫芽芽
  await page.click("[data-yaya='true']");
  await page.waitForFunction(() => {
    const m = document.querySelector("[data-mood]")?.getAttribute("data-mood");
    return m === "happy" || m === "listening";
  });
  log.push("call-yaya");
  await page.screenshot({ path: "evidence/20260723-smoke-02-call.png", type: "png" });

  // 3) 跟芽芽走 → 花园
  await page.click("[data-ways-toggle]");
  await page.waitForSelector("[data-ways='true']");
  await page.click("[data-portal='garden']");
  // transit optional
  try {
    await page.waitForSelector("[data-transit='true']", { timeout: 1500 });
    log.push("garden-transit");
  } catch {
    /* */
  }
  await page.waitForSelector("[data-place='garden']", { timeout: 5000 });
  log.push("garden");
  await page.mouse.click(500, 480);
  await page.screenshot({ path: "evidence/20260723-smoke-03-garden.png", type: "png" });

  // 4) 回家
  await page.click("[data-home='true']");
  try {
    await page.waitForSelector("[data-transit='true']", { timeout: 1500 });
  } catch {
    /* */
  }
  await page.waitForSelector("[data-place='home']", { timeout: 5000 });
  log.push("home");

  // 5) 打开 ways 确认画室
  await page.click("[data-ways-toggle]");
  await page.waitForSelector("[data-portal='draw']");
  log.push("draw-portal");
  await page.screenshot({ path: "evidence/20260723-smoke-04-ways.png", type: "png" });

  // 6) 点月亮换氛围
  await page.click("[data-moon='true']");
  await page.waitForSelector("[data-atmosphere='dawn']");
  log.push("dawn");
  await page.screenshot({ path: "evidence/20260723-smoke-05-dawn.png", type: "png" });

  console.log(JSON.stringify({ ok: true, log }));
} catch (e) {
  console.error(JSON.stringify({ ok: false, log, error: String(e) }));
  process.exitCode = 1;
} finally {
  await browser.close();
}
