/**
 * 浏览器真画：进入画室 → 画线 → 挂上小岛 → 确认 doodle 存在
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
  await page.goto(`${base}/?at=alive&place=draw&age=2`, {
    waitUntil: "networkidle0",
    timeout: 30000,
  });
  await page.evaluate(() => localStorage.removeItem("lunara.doodles.v1"));
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector("[data-place='draw']");
  await page.waitForSelector("[data-draw-canvas]");

  const box = await page.$eval("[data-draw-canvas]", (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });

  // 真实拖拽笔画
  await page.mouse.move(box.x + box.w * 0.25, box.y + box.h * 0.4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.w * 0.55, box.y + box.h * 0.55, { steps: 12 });
  await page.mouse.move(box.x + box.w * 0.7, box.y + box.h * 0.35, { steps: 10 });
  await page.mouse.up();

  await page.screenshot({ path: "evidence/20260723-R21-drawing.png", type: "png" });
  await page.click("[data-hang]");
  await page.waitForSelector("[data-place='home']");
  await page.waitForFunction(
    () => Number(document.querySelector("[data-doodles]")?.getAttribute("data-doodles")) >= 1,
  );
  const count = await page.$eval("[data-doodles]", (el) => el.getAttribute("data-doodles"));
  const frame = await page.$("[data-doodle]");
  await page.screenshot({ path: "evidence/20260723-R21-hung.png", type: "png" });
  console.log(JSON.stringify({ doodles: count, hung: Boolean(frame) }));
} finally {
  await browser.close();
}
