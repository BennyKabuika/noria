// Renders compose.html frame by frame in headless Chrome and encodes it with ffmpeg.
//   node render.mjs                      → out/noria-demo-silent.mp4 (60 fps) + out/timeline.json
//   node render.mjs --stills 3,12.5,20   → out/still-<t>.png (quick visual checks)
//   node render.mjs --comp logo-loop.html --name noria-logo-loop   → seamless hero loop (duration = window.LOOP)
import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";

const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const FPS = 60;
const here = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(here, "out");
fs.mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--hide-scrollbars", "--force-color-profile=srgb", "--disable-lcd-text", "--font-render-hinting=none"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const comp = arg("--comp", "compose.html");
const name = arg("--name", "noria-demo-silent");
await page.goto("file://" + path.join(here, comp));
await page.evaluate(() => document.fonts.ready);
const { total, cuts } = await page.evaluate(() => ({ total: window.TOTAL ?? window.LOOP, cuts: window.CUTS ?? [] }));

if (process.argv.includes("--events")) {
  fs.writeFileSync(path.join(out, "events.json"), JSON.stringify(await page.evaluate(() => window.EVENTS), null, 2));
  console.log("events written");
  await browser.close();
  process.exit(0);
}

const stillsArg = process.argv.indexOf("--stills");
if (stillsArg > -1) {
  for (const t of process.argv[stillsArg + 1].split(",").map(Number)) {
    await page.evaluate((t) => window.render(t), t);
    await page.screenshot({ path: path.join(out, `${comp === "compose.html" ? "still" : "logo"}-${t}.png`) });
    console.log("still", t);
  }
  await browser.close();
  process.exit(0);
}

if (comp === "compose.html") fs.writeFileSync(path.join(out, "timeline.json"), JSON.stringify({ total, cuts, fps: FPS }, null, 2));
const frames = Math.round(total * FPS);
const file = path.join(out, `${name}.mp4`);
const ff = spawn(
  "ffmpeg",
  ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-",
   "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", file],
  { stdio: ["pipe", "inherit", "inherit"] },
);
const t0 = Date.now();
for (let i = 0; i < frames; i++) {
  await page.evaluate((t) => window.render(t), i / FPS);
  const buf = await page.screenshot({ type: "png", optimizeForSpeed: true });
  if (!ff.stdin.write(buf)) await once(ff.stdin, "drain");
  if (i % 300 === 0) console.log(`frame ${i}/${frames} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
ff.stdin.end();
await once(ff, "close");
await browser.close();
console.log("done", file, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
