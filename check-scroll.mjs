import puppeteer from "puppeteer-core";

const browser = await puppeteer.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
await page.goto("http://localhost:3104", { waitUntil: "networkidle0", timeout: 60000 });
await new Promise((resolve) => setTimeout(resolve, 4000));

const before = await page.evaluate(() => ({
  scrollY: window.scrollY,
  bodyHeight: document.body.scrollHeight,
  sections: [...document.querySelectorAll("section")].map((section) => ({
    id: section.id,
    offsetTop: section.offsetTop,
    top: Math.round(section.getBoundingClientRect().top),
    height: Math.round(section.getBoundingClientRect().height),
    offsetParent: section.offsetParent?.tagName,
  })),
}));
console.log("BEFORE");
console.log(JSON.stringify(before, null, 2));

await page.evaluate(() => {
  const element = document.querySelector("#menu");
  if (element) window.scrollTo(0, element.offsetTop + 10);
});
await new Promise((resolve) => setTimeout(resolve, 2500));
const after = await page.evaluate(() => ({
  scrollY: window.scrollY,
  menuTop: Math.round(document.querySelector("#menu").getBoundingClientRect().top),
  ritualTop: Math.round(document.querySelector("#ritual").getBoundingClientRect().top),
}));
console.log("AFTER WINDOW SCROLL");
console.log(JSON.stringify(after, null, 2));
await page.screenshot({ path: "C:\\Users\\HILMAN\\AppData\\Local\\Temp\\opencode\\scroll-menu-window.png" });

await page.evaluate(() => document.querySelector("#menu")?.scrollIntoView({ block: "start" }));
await new Promise((resolve) => setTimeout(resolve, 2500));
const after2 = await page.evaluate(() => ({
  scrollY: window.scrollY,
  menuTop: Math.round(document.querySelector("#menu").getBoundingClientRect().top),
}));
console.log("AFTER SCROLL INTO VIEW");
console.log(JSON.stringify(after2, null, 2));
await page.screenshot({ path: "C:\\Users\\HILMAN\\AppData\\Local\\Temp\\opencode\\scroll-menu-intoview.png" });

await browser.close();
