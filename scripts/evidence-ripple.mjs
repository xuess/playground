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
  await page.waitForSelector("[data-place='home']");
  await page.mouse.click(640, 420);
  await page.waitForFunction(() => Number(document.querySelector("[data-ripple]")?.getAttribute("data-ripple")) >= 1);
  await page.screenshot({ path: "evidence/20260723-R18-ripple.png", type: "png" });
  const n = await page.$eval("[data-ripple]", (el) => el.getAttribute("data-ripple"));
  console.log(JSON.stringify({ ripples: n }));
} finally {
  await browser.close();
}
