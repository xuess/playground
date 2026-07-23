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
  await page.goto(`${base}/privacy`, { waitUntil: "networkidle0", timeout: 30000 });
  const text = await page.$eval("h1", (el) => el.textContent || "");
  const ext = await page.$$eval("a[href^='http']", (as) => as.map((a) => a.getAttribute("href")));
  await page.screenshot({ path: "evidence/20260723-R15-privacy.png", type: "png" });
  console.log(JSON.stringify({ text, externalHttpLinks: ext }));
} finally {
  await browser.close();
}
