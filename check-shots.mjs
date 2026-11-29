import puppeteer from "puppeteer-core";

const out = "C:\\Users\\HILMAN\\AppData\\Local\\Temp\\opencode";
const base = "http://localhost:3104";

const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function capture(name, width, height, section) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.goto(base, { waitUntil: "networkidle0", timeout: 60000 });
  await sleep(4000);

  if (section) {
    await page.evaluate((id) => {
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    }, section);
    await sleep(2600);
  }

  await page.screenshot({ path: `${out}\\${name}.png` });
  console.log(name, await page.evaluate(() => ({ scrollY: window.scrollY })));
  await page.close();
}

await capture("v2-desktop-hero", 1440, 900, null);
await capture("v2-desktop-ritual", 1440, 900, "ritual");
await capture("v2-desktop-menu", 1440, 900, "menu");
await capture("v2-desktop-kunjungi", 1440, 900, "kunjungi");
await capture("v2-mobile-hero", 390, 844, null);
await capture("v2-mobile-ritual", 390, 844, "ritual");
await capture("v2-mobile-menu", 390, 844, "menu");
await capture("v2-mobile-kunjungi", 390, 844, "kunjungi");

await browser.close();
