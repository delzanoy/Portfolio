// Records an autopilot run frame-exact.
//   node record.mjs <url> <outDir> [slow=0.25]
// The page's clock runs at `slow` speed (timers, rAF, performance.now, CSS/WAAPI
// animations), so the screencast catches every frame; frames are then re-timed
// to app time and resampled to a constant 60fps. Output: outDir/frames/*.jpg +
// outDir/manifest.json (one file name per output frame, plus step marks).
import { chromium } from "playwright";
import { mkdirSync, rmSync, writeFileSync, readdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { standInCaret } from "./caret.mjs";

const [url, outDir, slowArg] = process.argv.slice(2);
const SLOW = Number(slowArg ?? 0.25);
const W = 1440, H = 900, DSF = 2, FPS = 60;

rmSync(outDir, { recursive: true, force: true });
const frameDir = join(outDir, "frames");
mkdirSync(frameDir, { recursive: true });

const browser = await chromium.launch({
  args: [`--force-device-scale-factor=${DSF}`, "--hide-scrollbars", "--force-color-profile=srgb"],
});
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF });
await context.addInitScript((S) => {
  const pNow = performance.now.bind(performance);
  const t0 = pNow();
  performance.now = () => t0 + (pNow() - t0) * S;
  const dNow = Date.now;
  const d0 = dNow();
  Date.now = () => d0 + (dNow() - d0) * S;
  const raf = window.requestAnimationFrame.bind(window);
  // Chrome already slows rAF timestamps under Animation.setPlaybackRate; hand callbacks
  // the (slowed) performance.now instead so every clock in the page agrees.
  window.requestAnimationFrame = (cb) => raf(() => cb(performance.now()));
  const st = window.setTimeout.bind(window);
  window.setTimeout = (fn, ms = 0, ...a) => st(fn, ms / S, ...a);
  const si = window.setInterval.bind(window);
  window.setInterval = (fn, ms = 0, ...a) => si(fn, ms / S, ...a);
}, SLOW);
// The native caret blinks on a system timer the slowed clock misses; draw one that doesn't.
await context.addInitScript(standInCaret);

const page = await context.newPage();
const cdp = await context.newCDPSession(page);
await cdp.send("Animation.enable");
await cdp.send("Animation.setPlaybackRate", { playbackRate: SLOW });

const marks = [];
let done;
const finished = new Promise((r) => (done = r));
await page.exposeBinding("__autopilotMark", (_src, event, name) => {
  marks.push({ event, name: name ?? null, wall: Date.now() / 1000 });
  if (event === "done" || event === "stopped") done(event);
});
page.on("console", (m) => { if (m.type() === "error") console.log("page error:", m.text()); });

const frames = [];
cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
  const file = `f${String(frames.length).padStart(6, "0")}.jpg`;
  writeFileSync(join(frameDir, file), Buffer.from(data, "base64"));
  frames.push({ file, wall: metadata.timestamp });
  cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
});

await page.goto(url, { waitUntil: "load" });
await cdp.send("Animation.setPlaybackRate", { playbackRate: SLOW });
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: W * DSF, maxHeight: H * DSF });

const outcome = await Promise.race([finished, new Promise((r) => setTimeout(() => r("timeout"), (150 / SLOW) * 1000))]);
await page.waitForTimeout(1200 / SLOW);
await cdp.send("Page.stopScreencast");
await browser.close();
console.log("outcome:", outcome, "captured", frames.length, "frames");

// Re-time to app time and resample to constant FPS.
const wall0 = frames[0].wall;
const appT = (wall) => (wall - wall0) * SLOW;
const timed = frames.map((f) => ({ ...f, t: appT(f.wall) }));
const end = timed[timed.length - 1].t;
const out = [];
let i = 0;
for (let n = 0; n / FPS <= end; n++) {
  const target = n / FPS;
  while (i + 1 < timed.length && timed[i + 1].t <= target) i++;
  out.push(timed[i].file);
}
const used = new Set(out);
for (const f of readdirSync(frameDir)) if (!used.has(f)) unlinkSync(join(frameDir, f));

const manifest = {
  fps: FPS,
  width: W * DSF,
  height: H * DSF,
  slow: SLOW,
  frames: out,
  marks: marks.map((m) => ({ event: m.event, name: m.name, frame: Math.round(appT(m.wall) * FPS) })),
  sourceFramesPerAppSecond: +(frames.length / end).toFixed(1),
};
writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 1));
console.log(`${out.length} output frames (${(out.length / FPS).toFixed(1)}s), ${used.size} unique, ${manifest.sourceFramesPerAppSecond} source fps`);
console.log(manifest.marks.map((m) => `${m.frame}\t${m.event}\t${m.name ?? ""}`).join("\n"));
