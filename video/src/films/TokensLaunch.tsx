import { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import colors from "../../public/takes/tokens-colors/manifest.json";
import depth from "../../public/takes/tokens-depth/manifest.json";
import hero from "../../public/takes/tokens-hero/manifest.json";
import motion from "../../public/takes/tokens-motion/manifest.json";
import type_ from "../../public/takes/tokens-type/manifest.json";
import { IsometricMacro, type MacroKey } from "../IsometricMacro";
import { markFrame, type TakeManifest } from "../Take";

// Tokens, the Kushari design system's foundation layer, as a launch film at
// 1920×1080. Every shot is the real documentation page (capture/tokens-takes.mjs):
// type opens it, then colour, type, depth and light, and motion, each seen close
// and flat or on a tilted plane. Calm within the pace: one thing moves at a time,
// each shot has one slow move, and the words are the page's own.
//
// The scene lengths below are also the music's cuts (capture/tokens-music.py).

export const TOKENS_W = 1920;
export const TOKENS_H = 1080;
const OVERLAP = 12;
const BG = "#0a0a0a";
const CYAN = "#26c9c9";
const SANS = "Geist, sans-serif";
const MONO = "'Geist Mono', monospace";
const curve = Easing.bezier(0.65, 0, 0.35, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type Src = { dir: string; take: TakeManifest };
const src = (name: string, take: unknown): Src => ({ dir: `takes/tokens-${name}`, take: take as TakeManifest });
const HERO = src("hero", hero);
const COLORS = src("colors", colors);
const TYPE = src("type", type_);
const DEPTH = src("depth", depth);
const MOTION = src("motion", motion);
const at = (s: Src, name: string) => markFrame(s.take, name);

/** A take from frame `at`. Fills its box. */
function Play({ s, from }: { s: Src; from: number }) {
  const frame = useCurrentFrame();
  const i = Math.min(s.take.frames.length - 1, Math.max(0, Math.round(from + frame)));
  return <Img src={staticFile(`${s.dir}/frames/${s.take.frames[i]}`)} style={{ display: "block", width: "100%", height: "100%" }} />;
}

type Region = { x: number; y: number; w: number };

/** Flat and close: a 16:9 crop of the page (app pixels), easing between two regions. */
function Close({ s, from: start, a, b, len, hold = 0 }: { s: Src; from: number; a: Region; b: Region; len: number; hold?: number }) {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const t = curve(Math.max(0, Math.min(1, (frame - hold) / (len - hold * 2 || 1))));
  const mix = (p: number, q: number) => p + (q - p) * t;
  const scale = width / mix(a.w, b.w);
  return (
    <AbsoluteFill style={{ backgroundColor: BG, overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 1440, height: 900, transformOrigin: "0 0", transform: `scale(${scale}) translate(${-mix(a.x, b.x)}px, ${-mix(a.y, b.y)}px)` }}>
        <Play s={s} from={start} />
      </div>
    </AbsoluteFill>
  );
}

/** A take on the tilted plane. */
function Plane({ s, from, keys }: { s: Src; from: number; keys: MacroKey[] }) {
  return (
    <IsometricMacro keys={keys} look={{ fadeIn: 0, fadeOut: 0, tiltX: 46, turnZ: -22, maxBlur: 9, focusBand: 0.2 }}>
      <Play s={s} from={from} />
    </IsometricMacro>
  );
}

const rise = (frame: number, start: number) => ({
  opacity: interpolate(frame, [start, start + 30], [0, 1], clamp),
  transform: `translateY(${interpolate(frame, [start, start + 36], [18, 0], { ...clamp, easing: curve })}px)`,
});

/** Lines of type, each rising in after the one before. */
function TypeCard({ label, lines }: { label: string; lines: { text: string; dim?: boolean }[] }) {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: BG, justifyContent: "center", padding: "0 160px", fontFamily: SANS }}>
      <div style={{ ...rise(frame, 6), marginBottom: 40, display: "flex", alignItems: "center", gap: 16, fontFamily: MONO, fontSize: 22, letterSpacing: "0.22em", textTransform: "uppercase", color: CYAN }}>
        <span style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: CYAN }} />
        {label}
      </div>
      {lines.map((l, i) => (
        <div
          key={i}
          style={{
            ...rise(frame, 16 + i * 28),
            fontSize: 104,
            fontWeight: 600,
            lineHeight: 1.1,
            letterSpacing: "-0.035em",
            color: l.dim ? "rgba(255,255,255,0.38)" : "#fff",
          }}
        >
          {l.text}
        </div>
      ))}
    </AbsoluteFill>
  );
}

/** A chapter's name, bottom left, on a pane of dark glass so it reads over anything. */
function Caption({ n, name, note }: { n: string; name: string; note: string }) {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [18, 44], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div
        style={{
          position: "absolute",
          left: 72,
          bottom: 64,
          padding: "26px 40px 28px 36px",
          borderRadius: 24,
          background: "rgba(10,10,10,0.74)",
          backdropFilter: "blur(26px)",
          boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.09), 0 30px 80px rgba(0,0,0,0.5)",
          fontFamily: SANS,
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
          <span style={{ fontFamily: MONO, fontSize: 24, letterSpacing: "0.12em", color: CYAN }}>{n}</span>
          <span style={{ fontSize: 54, fontWeight: 600, letterSpacing: "-0.02em", color: "#fff" }}>{name}</span>
        </div>
        <div style={{ marginTop: 10, marginLeft: 56, fontFamily: MONO, fontSize: 21, letterSpacing: "0.03em", color: "rgba(255,255,255,0.6)" }}>{note}</div>
      </div>
    </AbsoluteFill>
  );
}

function EndCard() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: BG, justifyContent: "center", padding: "0 160px", fontFamily: SANS }}>
      <div style={{ ...rise(frame, 8), display: "flex", alignItems: "center", gap: 16, fontFamily: MONO, fontSize: 22, letterSpacing: "0.22em", textTransform: "uppercase", color: CYAN }}>
        <span style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: CYAN }} />
        Foundation · Layer 1
      </div>
      <div style={{ ...rise(frame, 20), marginTop: 36, fontSize: 224, fontWeight: 700, lineHeight: 1, letterSpacing: "-0.045em", color: "#fff" }}>Tokens</div>
      <div style={{ ...rise(frame, 34), fontSize: 224, fontWeight: 700, fontStyle: "italic", lineHeight: 1, letterSpacing: "-0.045em", color: "rgba(255,255,255,0.28)" }}>Archive</div>
      <div style={{ ...rise(frame, 56), marginTop: 56, fontSize: 40, color: "rgba(255,255,255,0.7)" }}>The Kushari design system.</div>
      <div style={{ ...rise(frame, 74), marginTop: 28, fontFamily: MONO, fontSize: 26, letterSpacing: "0.02em", color: CYAN }}>kushari-next.onrender.com/designsystem/tokens</div>
    </AbsoluteFill>
  );
}

type Scene = { len: number; render: (len: number) => React.ReactNode };

// Region h = w × 9/16. The page's content column is x 392–1304; its sections start
// near y 0 once a take has scrolled to them.
const scenes: Scene[] = [
  // What it is.
  {
    len: 200,
    render: () => (
      <TypeCard label="Kushari · Design system" lines={[{ text: "Every colour, curve" }, { text: "and shadow," }, { text: "named once.", dim: true }]} />
    ),
  },
  // The page itself, opening.
  {
    len: 210,
    render: (len) => <Close s={HERO} from={30} a={{ x: 340, y: 150, w: 1060 }} b={{ x: 352, y: 166, w: 1030 }} len={len} />,
  },
  // 01 Colour: a scale, one swatch copied.
  {
    len: 230,
    render: (len) => (
      <AbsoluteFill>
        <Close s={COLORS} from={at(COLORS, "scales")} a={{ x: 372, y: 200, w: 968 }} b={{ x: 523, y: 235, w: 520 }} len={len} hold={20} />
        <Caption n="01" name="Colour" note="Scales built for #0A0A0A. Click a swatch to copy." />
      </AbsoluteFill>
    ),
  },
  // Colour, down through the families, on the plane.
  {
    len: 260,
    render: (len) => (
      <Plane
        s={COLORS}
        from={at(COLORS, "down")}
        keys={[
          { frame: 0, x: 700, y: 300, zoom: 1.5 },
          { frame: len, x: 900, y: 500, zoom: 1.6 },
        ]}
      />
    ),
  },
  // 02 Type: three families.
  {
    len: 250,
    render: (len) => (
      <AbsoluteFill>
        <Close s={TYPE} from={at(TYPE, "families")} a={{ x: 372, y: 205, w: 968 }} b={{ x: 380, y: 240, w: 952 }} len={len} />
        <Caption n="02" name="Type" note="Three families, one hierarchy." />
      </AbsoluteFill>
    ),
  },
  // 03 Depth: elevation.
  {
    len: 190,
    render: (len) => (
      <AbsoluteFill>
        <Close s={DEPTH} from={at(DEPTH, "shadows")} a={{ x: 372, y: 190, w: 968 }} b={{ x: 380, y: 215, w: 952 }} len={len} />
        <Caption n="03" name="Depth" note="Elevation from xs to 2xl." />
      </AbsoluteFill>
    ),
  },
  // ...and light, on the plane.
  {
    len: 260,
    render: (len) => (
      <Plane
        s={DEPTH}
        from={at(DEPTH, "glows") + 110}
        keys={[
          { frame: 0, x: 640, y: 380, zoom: 1.9 },
          { frame: len, x: 900, y: 420, zoom: 2.0 },
        ]}
      />
    ),
  },
  // 04 Motion.
  {
    len: 300,
    render: (len) => (
      <AbsoluteFill>
        <Close s={MOTION} from={at(MOTION, "motion")} a={{ x: 372, y: 190, w: 968 }} b={{ x: 380, y: 210, w: 952 }} len={len} />
        <Caption n="04" name="Motion" note="75ms to 800ms. Four calibrated curves." />
      </AbsoluteFill>
    ),
  },
  // Everything checked.
  {
    len: 200,
    render: (len) => (
      <AbsoluteFill>
        <Close s={MOTION} from={at(MOTION, "wcag") + 164} a={{ x: 372, y: 180, w: 968 }} b={{ x: 380, y: 200, w: 952 }} len={len} />
        <Caption n="05" name="Contrast" note="AA checked, token by token." />
      </AbsoluteFill>
    ),
  },
  { len: 250, render: () => <EndCard /> },
];

/** Each scene crossfades over the one before; the last returns to black. */
function Fade({ len, first, last, children }: { len: number; first: boolean; last: boolean; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const o = interpolate(frame, last ? [0, OVERLAP, len - 24, len] : [0, first ? 1 : OVERLAP], last ? [0, 1, 1, 0] : [first ? 1 : 0, 1], clamp);
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
}

const starts = scenes.reduce<number[]>((acc, _, i) => [...acc, i === 0 ? 0 : acc[i - 1] + scenes[i - 1].len - OVERLAP], []);
export const tokensLaunchDuration = starts[starts.length - 1] + scenes[scenes.length - 1].len;

export function TokensLaunch() {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all([
      new FontFace("Geist", `url(${staticFile("fonts/Geist.woff2")})`, { weight: "100 900" }).load(),
      new FontFace("Geist Mono", `url(${staticFile("fonts/GeistMono.woff2")})`, { weight: "100 900" }).load(),
    ])
      .then((fs) => {
        fs.forEach((f) => document.fonts.add(f));
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [handle]);
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <Audio src={staticFile("audio/tokens-bgm.wav")} />
      {scenes.map((s, i) => (
        <Sequence key={i} from={starts[i]} durationInFrames={s.len}>
          <Fade len={s.len} first={i === 0} last={i === scenes.length - 1}>
            {s.render(s.len)}
          </Fade>
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
