/**
 * R207 全 portal 往返冒烟：age5 依次进入花园/潮汐/画室/声之夜/捉迷藏并回家
 */
import puppeteer from "puppeteer-core";
import fs from "fs";

const chromePath =
  process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const base = process.argv[2] || "http://localhost:3000";

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  defaultViewport: { width: 1280, height: 800 },
});

const log = [];
const report = { ok: false, log };

try {
  const page = await browser.newPage();
  await page.goto(`${base}/?at=alive&age=5`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(() => {
    localStorage.setItem("lunara.ageBand", "5");
    localStorage.setItem(
      "lunara.parent.v1",
      JSON.stringify({ minutes: 60, quiet: false, updatedAt: Date.now() }),
    );
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector("[data-ways-toggle]", { timeout: 8000 });
  log.push("alive");

  const portals = ["garden", "tide", "draw", "song", "seek"];
  for (const portal of portals) {
    await page.click("[data-ways-toggle]");
    await new Promise((r) => setTimeout(r, 250));
    await page.waitForSelector(`[data-portal='${portal}']`, { timeout: 5000 });
    await page.click(`[data-portal='${portal}']`);
    await page.waitForSelector(`[data-place='${portal}']`, { timeout: 8000 });
    await new Promise((r) => setTimeout(r, 1100));
    log.push(`enter-${portal}`);

    if (portal === "song") {
      await page.click("[data-note='0']");
      await page.click("[data-note='1']");
    }

    const home = (await page.$("[data-home='true']")) || (await page.$("[data-hang]"));
    await home.click();
    // song/seek leave may show transit first
    await page.waitForFunction(
      () => {
        const alive = document.querySelector("[data-phase='alive']");
        const transit = document.querySelector("[data-transit='true']");
        return !!alive || !!transit;
      },
      { timeout: 8000 },
    );
    await page.waitForSelector("[data-phase='alive']", { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 1100));
    log.push(`home-from-${portal}`);
  }

  await page.screenshot({ path: "evidence/20260723-R207-portals-roundtrip.png", type: "png" });
  report.ok = true;
} catch (e) {
  report.error = String(e);
  report.ok = false;
} finally {
  fs.writeFileSync("evidence/20260723-R207-report.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  await browser.close();
  if (!report.ok) process.exit(1);
}
