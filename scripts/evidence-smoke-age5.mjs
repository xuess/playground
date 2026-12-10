/**
 * R24：age=5 声之夜 + 捉迷藏浏览器真点冒烟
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
  args: ["--hide-scrollbars", "--window-size=1280,800"],
  defaultViewport: { width: 1280, height: 800 },
});

const log = [];
const report = { ok: false, log };

try {
  const page = await browser.newPage();
  await page.goto(`${base}/?at=alive&age=5`, { waitUntil: "networkidle0", timeout: 30000 });
  await page.waitForSelector("[data-phase='alive']");
  const ageAttr = await page.$eval("[data-age]", (el) => el.getAttribute("data-age"));
  log.push(`age:${ageAttr}`);
  if (ageAttr !== "5") throw new Error(`expected age 5, got ${ageAttr}`);

  // 声之夜
  await page.click("[data-ways-toggle]");
  await page.waitForSelector("[data-portal='song']");
  await page.click("[data-portal='song']");
  await page.waitForSelector("[data-place='song']");
  log.push("song");
  for (const i of [0, 2, 4, 1]) {
    await page.click(`[data-note='${i}']`);
  }
  log.push("notes");
  await page.screenshot({ path: "evidence/20260723-R24-song.png", type: "png" });
  await page.click("[data-home='true']");
  await page.waitForSelector("[data-place='home']");
  log.push("home-from-song");

  // 捉迷藏：点遍所有 spot 直到找到
  await page.click("[data-ways-toggle]");
  await page.waitForSelector("[data-portal='seek']");
  await page.click("[data-portal='seek']");
  await page.waitForSelector("[data-place='seek']");
  log.push("seek");
  const spots = ["left", "moon", "right"];
  for (const id of spots) {
    await page.click(`[data-spot='${id}']`);
    const found = await page.$eval("[data-place='seek']", (el) => el.getAttribute("data-found"));
    if (found === "1") {
      log.push(`found:${id}`);
      break;
    }
  }
  const found = await page.$eval("[data-place='seek']", (el) => el.getAttribute("data-found"));
  if (found !== "1") throw new Error("seek not found after all spots");
  const line = await page.$eval("[data-seek-line='true']", (el) => el.textContent || "");
  if (!line.includes("找到")) throw new Error(`seek line unexpected: ${line}`);
  log.push("seek-ok");
  await page.screenshot({ path: "evidence/20260723-R24-seek.png", type: "png" });

  report.ok = true;
  report.log = log;
  fs.writeFileSync("evidence/20260723-R24-report.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} catch (e) {
  report.error = String(e);
  report.log = log;
  fs.writeFileSync("evidence/20260723-R24-report.json", JSON.stringify(report, null, 2));
  console.error(JSON.stringify(report));
  process.exitCode = 1;
} finally {
  await browser.close();
}
