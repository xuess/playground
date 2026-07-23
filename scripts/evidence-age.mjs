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
  await page.goto(`${base}/?at=alive&age=2`, { waitUntil: "networkidle0", timeout: 30000 });
  await page.waitForSelector("[data-age='2']");
  const tone2 = await page.$eval("[data-tone]", (el) => el.getAttribute("data-tone"));
  const song2 = await page.$("[data-portal='song']");
  await page.screenshot({ path: "evidence/20260723-R11-age2.png", type: "png" });

  await page.goto(`${base}/?at=alive&age=5`, { waitUntil: "networkidle0", timeout: 30000 });
  await page.waitForSelector("[data-age='5']");
  const tone5 = await page.$eval("[data-tone]", (el) => el.getAttribute("data-tone"));
  const song5 = await page.$("[data-portal='song']");
  await page.screenshot({ path: "evidence/20260723-R11-age5.png", type: "png" });

  console.log(
    JSON.stringify({
      tone2,
      song2: Boolean(song2),
      tone5,
      song5: Boolean(song5),
    }),
  );
} finally {
  await browser.close();
}
