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
  await page.goto(`${base}/?at=alive&place=seek`, { waitUntil: "networkidle0", timeout: 30000 });
  await page.waitForSelector("[data-place='seek']");
  for (const id of ["left", "moon", "right"]) {
    const found = await page.$eval("[data-found]", (el) => el.getAttribute("data-found"));
    if (found === "1") break;
    await page.click(`[data-spot='${id}']`);
    await new Promise((r) => setTimeout(r, 200));
  }
  await page.waitForSelector("[data-found='1']");
  await page.screenshot({ path: "evidence/20260723-R10-found.png", type: "png" });
  console.log("ok seek found");
} finally {
  await browser.close();
}
