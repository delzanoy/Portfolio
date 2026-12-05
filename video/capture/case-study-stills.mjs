// Stills of the Kushari case study page, for the social cut (KushariSocial).
// One PNG per section at 2x, plus the rects the cut needs (in CSS pixels,
// relative to each section): each chapter's app frame, where its recorded run
// is laid back in, and the lines the camera frames.
//
// Usage: node capture/case-study-stills.mjs [url] [outDir]
// Needs the portfolio dev server running. Reduced motion is on, so every app
// frame holds its poster and nothing moves while the shots are taken.

import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const url = process.argv[2] ?? "http://localhost:3000/?work=kushari";
const out = process.argv[3] ?? "public/social/kushari";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: 1600 },
  deviceScaleFactor: 2,
  reducedMotion: "reduce",
});
await page.goto(url, { waitUntil: "networkidle" });
await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
await page.waitForSelector("section#chapter-04");
await page.evaluate(() => document.fonts.ready);

// Tag the sections, and measure what the cut frames inside them.
const rects = await page.evaluate(() => {
  const label = (text) => [...document.querySelectorAll("article p")].find((p) => p.textContent.trim() === text);
  const tag = (el, name) => el && el.setAttribute("data-shot", name);
  const rel = (el, base) => {
    const a = el.getBoundingClientRect();
    const b = base.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, width: a.width, height: a.height };
  };

  const shots = {
    hero: document.querySelector("article header"),
    context: label("Problem")?.closest("section"),
    principles: label("Principles")?.closest("section"),
    decisions: label("Decisions")?.closest("section"),
    touchpoints: document.querySelector('section[aria-label="Touchpoints"]'),
  };
  for (const n of ["01", "02", "03", "04"]) shots[`chapter-${n}`] = document.getElementById(`chapter-${n}`);

  const result = {};
  for (const [name, el] of Object.entries(shots)) {
    if (!el) throw new Error(`no section for ${name}`);
    tag(el, name);
    const r = el.getBoundingClientRect();
    result[name] = { width: r.width, height: r.height, parts: {} };
  }

  // Context: the question block.
  const findOut = label("What I set out to find out")?.parentElement;
  result.context.parts.findOut = rel(findOut, shots.context);
  // Decisions: each entry, and its Cost line.
  const entries = [...shots.decisions.querySelectorAll(":scope > div > div")];
  entries.forEach((e, i) => {
    result.decisions.parts[`entry${i + 1}`] = rel(e, shots.decisions);
    const cost = [...e.querySelectorAll("dt")].find((d) => d.textContent.trim() === "Cost")?.parentElement;
    if (cost) result.decisions.parts[`cost${i + 1}`] = rel(cost, shots.decisions);
  });
  // Touchpoints: the list and the stage.
  result.touchpoints.parts.list = rel(shots.touchpoints.querySelector('nav[aria-label="Chapters"]'), shots.touchpoints);
  result.touchpoints.parts.stage = rel(shots.touchpoints.querySelector("button"), shots.touchpoints);
  // Chapters: the app frame and the beats.
  for (const n of ["01", "02", "03", "04"]) {
    const s = shots[`chapter-${n}`];
    result[`chapter-${n}`].parts.frame = rel(s.querySelector("figure > div"), s);
    result[`chapter-${n}`].parts.beats = rel(s.querySelector("ol"), s);
  }
  return result;
});

for (const name of Object.keys(rects)) {
  await page.locator(`[data-shot="${name}"]`).screenshot({ path: `${out}/${name}.png` });
}
writeFileSync(`${out}/rects.json`, JSON.stringify(rects, null, 2) + "\n");
console.log(Object.entries(rects).map(([k, v]) => `${k} ${Math.round(v.width)}x${Math.round(v.height)}`).join("\n"));
await browser.close();
