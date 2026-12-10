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
  await page.goto(`${base}/?at=alive&place=garden&age=3`, {
    waitUntil: "networkidle0",
    timeout: 30000,
  });
  await page.evaluate(() => localStorage.removeItem("lunara.milestones.v1"));
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector("[data-place='garden']");
  await page.click("[data-place='garden']", { offset: { x: 400, y: 450 } });
  await page.click("[data-home='true']");
  // may hit transit
  try {
    await page.waitForSelector("[data-transit='true']", { timeout: 1500 });
  } catch {
    /* optional */
  }
  await page.waitForSelector("[data-place='home']", { timeout: 5000 });
  await page.waitForFunction(() => Number(document.querySelector("[data-stars]")?.getAttribute("data-stars")) >= 1);
  const stars = await page.$eval("[data-stars]", (el) => el.getAttribute("data-stars"));
  const starEl = await page.$("[data-memory-star]");
  await page.screenshot({ path: "evidence/20260723-R12-star.png", type: "png" });
  console.log(JSON.stringify({ stars, hasStarEl: Boolean(starEl) }));
} finally {
  await browser.close();
}
