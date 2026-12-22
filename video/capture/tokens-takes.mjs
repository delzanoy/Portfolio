// Records the Tokens page of the Kushari design system, shot by shot, for the
// launch film (src/films/TokensLaunch.tsx).
//   CHROME=<chrome-headless-shell> node capture/tokens-takes.mjs [take ...]
// Reads the hosted page (TOKENS_URL overrides, e.g. a local `next dev`).
// Same method as record.mjs and portfolio-takes.mjs: the page's clock runs at
// SLOW speed so the screencast catches every frame, then frames are re-timed to
// app time at 60fps. Writes public/takes/tokens-<take>/ (frames + manifest with
// named marks). The engine is copied, not shared, so each film's takes can be
// re-recorded without touching the others.
import { chromium } from "playwright";
import { mkdirSync, rmSync, writeFileSync, readdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";

const URL_ = process.env.TOKENS_URL ?? "https://kushari-next.onrender.com/designsystem/tokens";
const SLOW = 0.125, FPS = 60;
const exe = process.env.CHROME;
const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };

function init({ S, cursor }) {
  const pNow = performance.now.bind(performance);
  const t0 = pNow();
  performance.now = () => t0 + (pNow() - t0) * S;
  const dNow = Date.now, d0 = dNow();
  Date.now = () => d0 + (dNow() - d0) * S;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf(() => cb(performance.now()));
  const st = window.setTimeout.bind(window);
  window.setTimeout = (fn, ms = 0, ...a) => st(fn, ms / S, ...a);
  const si = window.setInterval.bind(window);
  window.setInterval = (fn, ms = 0, ...a) => si(fn, ms / S, ...a);
  if (!cursor) return;
  // Headless Chrome draws no pointer: stand one in
  addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div");
    c.innerHTML = '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2l15 8.5-6.6 1.5L8 18.5z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>';
    c.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px)";
    document.documentElement.appendChild(c);
    addEventListener("pointermove", (e) => { c.style.transform = `translate(${e.clientX - 3}px, ${e.clientY - 2}px)`; }, true);
  });
}

async function record(name, { cursor = false, fromLoad = false }, run) {
  const device = DESKTOP;
  const outDir = `public/takes/tokens-${name}`;
  rmSync(outDir, { recursive: true, force: true });
  const frameDir = join(outDir, "frames");
  mkdirSync(frameDir, { recursive: true });

  const browser = await chromium.launch({
    executablePath: exe,
    args: [`--force-device-scale-factor=${device.deviceScaleFactor}`, "--hide-scrollbars", "--force-color-profile=srgb", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
  });
  const context = await browser.newContext(device);
  await context.addInitScript(init, { S: SLOW, cursor });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Animation.enable");

  const frames = [], marks = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    const file = `f${String(frames.length).padStart(6, "0")}.jpg`;
    writeFileSync(join(frameDir, file), Buffer.from(data, "base64"));
    frames.push({ file, wall: metadata.timestamp });
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  let started = 0;
  const start = async () => {
    started = Date.now() / 1000;
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: device.viewport.width * device.deviceScaleFactor, maxHeight: device.viewport.height * device.deviceScaleFactor });
  };

  let mouse = { x: 1100, y: 800 };
  const api = {
    page,
    start,
    mark: (m) => marks.push({ event: "step", name: m, wall: Date.now() / 1000 }),
    /** Wait, in the page's own seconds. */
    wait: (s) => page.waitForTimeout((s / SLOW) * 1000),
    /** Ease the page to scroll position y over s seconds. */
    scroll: (y, s) => page.evaluate(([y, ms]) => new Promise((done) => {
      const from = scrollY, t0 = performance.now();
      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
      const step = () => {
        const t = Math.min(1, (performance.now() - t0) / ms);
        window.scrollTo(0, from + (y - from) * ease(t));
        t < 1 ? requestAnimationFrame(step) : done();
      };
      step();
    }), [y, s * 1000]),
    /** Ease the pointer to a point over s seconds. */
    move: async (x, y, s) => {
      const from = { ...mouse }, n = Math.max(2, Math.round(s * 30));
      const t0 = Date.now();
      for (let i = 1; i <= n; i++) {
        const t = i / n, k = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        await page.mouse.move(from.x + (x - from.x) * k, from.y + (y - from.y) * k);
        const due = t0 + (i / n) * (s / SLOW) * 1000;
        if (due > Date.now()) await page.waitForTimeout(due - Date.now());
      }
      mouse = { x, y };
    },
  };

  await cdp.send("Animation.setPlaybackRate", { playbackRate: SLOW });
  if (fromLoad) await start();
  await page.goto(URL_, { waitUntil: "load", timeout: 180000 });
  await cdp.send("Animation.setPlaybackRate", { playbackRate: SLOW });
  await run(api);
  await cdp.send("Page.stopScreencast");
  await browser.close();

  const wall0 = fromLoad ? frames[0].wall : started;
  const appT = (wall) => (wall - wall0) * SLOW;
  const end = appT(frames[frames.length - 1].wall);
  const out = [];
  let i = 0;
  for (let n = 0; n / FPS <= end; n++) {
    while (i + 1 < frames.length && appT(frames[i + 1].wall) <= n / FPS) i++;
    out.push(frames[i].file);
  }
  const used = new Set(out);
  for (const f of readdirSync(frameDir)) if (!used.has(f)) unlinkSync(join(frameDir, f));
  const manifest = {
    fps: FPS,
    width: device.viewport.width * device.deviceScaleFactor,
    height: device.viewport.height * device.deviceScaleFactor,
    frames: out,
    marks: marks.map((m) => ({ event: m.event, name: m.name, frame: Math.max(0, Math.round(appT(m.wall) * FPS)) })),
  };
  writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 1));
  console.log(name, `${(out.length / FPS).toFixed(1)}s`, `${used.size} unique`, manifest.marks.map((m) => `${m.name}@${m.frame}`).join(" "));
}

/** Where a section starts on the page. */
const sectionTop = (page, id) => page.evaluate((i) => document.getElementById(i).getBoundingClientRect().top + scrollY, id);
/** Jump (no animation) so a section's heading sits at the top, then let its reveals settle. */
const jumpTo = async ({ page, wait }, id, settle = 2.2) => {
  const y = await sectionTop(page, id);
  await page.evaluate((y) => window.scrollTo(0, y - 40), y);
  await wait(settle);
  return y - 40;
};

const takes = {
  // The opening, from the first frame
  hero: () => record("hero", { fromLoad: true }, async ({ wait }) => { await wait(7); }),

  // Colour: a scale, a click that copies a swatch, then down through the families
  colors: () => record("colors", { cursor: true }, async (api) => {
    const { page, start, wait, scroll, move, mark } = api;
    const y0 = await jumpTo(api, "colors");
    await page.mouse.move(1100, 800);
    await start();
    await wait(0.6);
    mark("scales");
    await move(783, 341, 1.4); // cyan 500
    await wait(0.4);
    mark("click");
    await page.mouse.click(783, 341);
    await wait(1.8);
    mark("down");
    await move(1100, 700, 0.7);
    await scroll(y0 + 490, 3.2);
    await wait(1.6);
    await scroll(y0 + 980, 3.2);
    await wait(1.6);
  }),

  // Type: three families, then the anatomical scale
  type: () => record("type", {}, async (api) => {
    const { start, wait, scroll, mark } = api;
    const y0 = await jumpTo(api, "typography");
    await start();
    await wait(0.8);
    mark("families");
    await wait(2.2);
    mark("scale");
    await scroll(y0 + 520, 3.4);
    await wait(2.2);
  }),

  // Depth: elevation, then light
  depth: () => record("depth", {}, async (api) => {
    const { start, wait, scroll, mark } = api;
    await jumpTo(api, "shadows", 3);
    await start();
    await wait(0.8);
    mark("shadows");
    await wait(3);
    mark("glows");
    const g = await sectionTop(api.page, "glows");
    await scroll(g - 40, 3.2);
    await wait(3);
  }),

  // Motion: time and curves, then the contrast table
  motion: () => record("motion", {}, async (api) => {
    const { page, start, wait, scroll, mark } = api;
    await jumpTo(api, "motion", 1.5);
    await start();
    await wait(0.6);
    mark("motion");
    await wait(5.5);
    mark("wcag");
    const w = await sectionTop(page, "wcag");
    await scroll(w - 40, 3.4);
    await wait(2.6);
  }),
};

const want = process.argv.slice(2);
for (const name of want.length ? want : Object.keys(takes)) await takes[name]();
