/**
 * R37 合成冒烟：age5 声之夜/捉迷藏 + 潮汐涟漪 + 挂画放大（可重复跑）
 */
import puppeteer from "puppeteer-core";
import fs from "fs";

const chromePath =
  process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const base = process.argv[2] || "http://localhost:3000";
const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  args: ["--hide-scrollbars", "--window-size=1280,800"],
  defaultViewport: { width: 1280, height: 800 },
});

const log = [];
const report = { ok: false, log };

try {
  const page = await browser.newPage();
  const tiny =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6aAAAAAElFTkSuQmCC";

  await page.goto(`${base}/?at=alive&age=5`, { waitUntil: "networkidle0", timeout: 30000 });
  await page.evaluate((dataUrl) => {
    localStorage.setItem(
      "lunara.doodles.v1",
      JSON.stringify([{ id: "smoke-d1", dataUrl, createdAt: Date.now() }]),
    );
  }, tiny);
  await page.reload({ waitUntil: "networkidle0" });
  log.push("alive-age5");

  // 挂画放大
  await page.waitForSelector("[data-doodle='smoke-d1']");
  const box = await page.$eval("[data-doodle='smoke-d1']", (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await page.mouse.click(box.x, box.y);
  await page.waitForSelector("[data-doodle-viewer='true']");
  log.push("doodle-open");
  await page.click("[data-doodle-viewer='true']");
  await page.waitForFunction(() => !document.querySelector("[data-doodle-viewer='true']"));
  log.push("doodle-close");

  // 潮汐
  await page.click("[data-ways-toggle]");
  await page.waitForSelector("[data-portal='tide']");
  await page.click("[data-portal='tide']");
  await page.waitForSelector("[data-place='tide']");
  const before = Number(await page.$eval("[data-tide-marks]", (el) => el.getAttribute("data-tide-marks")));
  const tidePt = await page.evaluate(() => {
    for (const [x, y] of [
      [200, 700],
      [900, 680],
      [300, 720],
    ]) {
      const t = document.elementFromPoint(x, y);
      if (t && t.closest("[data-place='tide']") && !t.closest("button")) return { x, y };
    }
    return { x: 200, y: 700 };
  });
  await page.mouse.click(tidePt.x, tidePt.y);
  await page.waitForFunction(
    (n) => Number(document.querySelector("[data-tide-marks]")?.getAttribute("data-tide-marks")) > n,
    {},
    before,
  );
  log.push("tide-mark");
  await page.click("[data-home='true']");
  await page.waitForSelector("[data-place='home']");

  // 声之夜
  await page.click("[data-ways-toggle]");
  await page.waitForSelector("[data-portal='song']");
  await page.click("[data-portal='song']");
  await page.waitForSelector("[data-place='song']");
  for (const i of [0, 2, 4]) await page.click(`[data-note='${i}']`);
  log.push("song-notes");
  await page.click("[data-home='true']");
  await page.waitForSelector("[data-place='home']");

  // 捉迷藏
  await page.click("[data-ways-toggle]");
  await page.waitForSelector("[data-portal='seek']");
  await page.click("[data-portal='seek']");
  await page.waitForSelector("[data-place='seek']");
  for (const id of ["left", "moon", "right"]) {
    await page.click(`[data-spot='${id}']`);
    const found = await page.$eval("[data-place='seek']", (el) => el.getAttribute("data-found"));
    if (found === "1") break;
  }
  await page.waitForSelector("[data-seek-celebrate]");
  log.push("seek-found");

  await page.screenshot({ path: `evidence/${stamp}-R37-smoke.png`, type: "png" });
  report.ok = true;
  report.log = log;
  fs.writeFileSync(`evidence/${stamp}-R37-report.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} catch (e) {
  report.error = String(e);
  report.log = log;
  fs.writeFileSync(`evidence/${stamp}-R37-report.json`, JSON.stringify(report, null, 2));
  console.error(JSON.stringify(report));
  process.exitCode = 1;
} finally {
  await browser.close();
}
