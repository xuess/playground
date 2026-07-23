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
  await page.goto(`${base}/?at=alive`, { waitUntil: "networkidle0" });
  await page.evaluate(() => {
    const el = document.querySelector("[data-parent-trigger]");
    for (let i = 0; i < 5; i++) el.click();
  });
  await page.waitForSelector("[data-parent='true']");
  for (const d of ["1", "2", "3", "4"]) await page.click(`[data-key='${d}']`);
  await page.waitForSelector("[data-parent-mute]");
  await page.click("[data-parent-mute]");
  await page.click("[data-parent-save]");
  const muted = await page.evaluate(() => localStorage.getItem("lunara.muted"));
  await page.screenshot({ path: "evidence/20260723-R17-mute.png", type: "png" });
  console.log(JSON.stringify({ muted }));
} finally {
  await browser.close();
}
