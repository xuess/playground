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
  await page.goto(`${base}/?at=alive&place=song`, { waitUntil: "networkidle0", timeout: 30000 });
  await page.waitForSelector("[data-place='song']");
  await page.click("[data-note='0']");
  await page.click("[data-note='2']");
  await page.click("[data-note='4']");
  await page.screenshot({ path: "evidence/20260723-R9-song.png", type: "png" });
  await page.click("[data-home='true']");
  await page.waitForSelector("[data-place='home']");
  console.log("ok song night notes + home");
} finally {
  await browser.close();
}
