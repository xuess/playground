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
  await page.waitForSelector("[data-parent-trigger]");
  await page.evaluate(() => {
    const el = document.querySelector("[data-parent-trigger]");
    if (!el) throw new Error("no trigger");
    for (let i = 0; i < 5; i++) el.click();
  });
  await page.waitForSelector("[data-parent='true']", { timeout: 5000 });
  for (const d of ["1", "2", "3", "4"]) await page.click(`[data-key='${d}']`);
  await page.waitForSelector("[data-parent-panel='true']");
  await page.click("[data-age-option='4']");
  await page.click("[data-parent-save]");
  await page.waitForSelector("[data-age='4']");
  await page.screenshot({ path: "evidence/20260723-R14-parent.png", type: "png" });
  const age = await page.$eval("[data-age]", (el) => el.getAttribute("data-age"));
  console.log(JSON.stringify({ age }));
} finally {
  await browser.close();
}
