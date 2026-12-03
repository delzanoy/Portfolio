import { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import rects from "../../public/social/kushari/rects.json";
import onboarding from "../../public/takes/kushari-onboarding/manifest.json";
import proposals from "../../public/takes/kushari-proposals/manifest.json";
import transactions from "../../public/takes/kushari-transactions/manifest.json";
import wallets from "../../public/takes/kushari-wallets/manifest.json";
import { IsometricMacro, type MacroKey } from "../IsometricMacro";
import { Take, markFrame, type TakeManifest } from "../Take";

// The case study as a launch film, 4:5 for LinkedIn and X. A question, the
// case study page on a tilted plane, the answer, then proof from the real app
// (four chapters, alternating flat crops and isometric shots), the decisions
// and what they cost, the page playing the app, and a title card.
//
// Calm within the pace: one thing moves at a time, type rises a line at a
// time, each shot has one slow move. Page stills come from
// capture/case-study-stills.mjs; runs from the chapter takes.

export const SOCIAL_W = 1080;
export const SOCIAL_H = 1350;
const ASPECT = SOCIAL_H / SOCIAL_W;
const OVERLAP = 12;
const BG = "#050505";
const curve = Easing.bezier(0.65, 0, 0.35, 1);
const FONT = "Tasa, sans-serif";

type Rect = { x: number; y: number; width: number; height: number };
type Section = { width: number; height: number; parts: Record<string, Rect> };
const R = rects as unknown as Record<string, Section>;

const P = { dir: "takes/kushari-proposals", take: proposals as TakeManifest };
const W = { dir: "takes/kushari-wallets", take: wallets as TakeManifest };
const T = { dir: "takes/kushari-transactions", take: transactions as TakeManifest };
const O = { dir: "takes/kushari-onboarding", take: onboarding as TakeManifest };
type Src = typeof P;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ── Pieces ────────────────────────────────────────────────────────────────

/** Lines of type, each rising in after the one before. */
function TypeCard({ label, lines }: { label?: string; lines: { text: string; dim?: boolean }[] }) {
  const frame = useCurrentFrame();
  const rise = (start: number) => ({
    opacity: interpolate(frame, [start, start + 30], [0, 1], clamp),
    transform: `translateY(${interpolate(frame, [start, start + 36], [18, 0], { ...clamp, easing: curve })}px)`,
  });
  return (
    <AbsoluteFill style={{ backgroundColor: BG, justifyContent: "center", padding: "0 100px", fontFamily: FONT }}>
      {label && (
        <div style={{ ...rise(6), marginBottom: 34, fontSize: 24, letterSpacing: "0.24em", textTransform: "uppercase", color: "rgba(255,255,255,0.42)" }}>
          {label}
        </div>
      )}
      {lines.map((l, i) => (
        <div
          key={i}
          style={{
            ...rise(14 + i * 26),
            fontSize: 72,
            fontWeight: 600,
            lineHeight: 1.12,
            letterSpacing: "-0.02em",
            color: l.dim ? "rgba(255,255,255,0.4)" : "#fff",
          }}
        >
          {l.text}
        </div>
      ))}
    </AbsoluteFill>
  );
}

/** A chapter's name in the corner of a proof shot. */
function Caption({ n, name }: { n: string; name: string }) {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [18, 42], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left: 80, bottom: 84, opacity: o, fontFamily: FONT, display: "flex", gap: 18, alignItems: "baseline" }}>
      <span style={{ fontSize: 26, color: "rgba(255,255,255,0.45)", letterSpacing: "0.1em" }}>{n}</span>
      <span style={{ fontSize: 34, fontWeight: 600, color: "#fff" }}>{name}</span>
    </div>
  );
}

/** A portrait crop of a take (app pixels), easing from one region to another. */
function FlatTake({ src, at, from, to, len }: { src: Src; at: number; from: { x: number; y: number; w: number }; to: { x: number; y: number; w: number }; len: number }) {
  const frame = useCurrentFrame();
  const t = curve(Math.min(1, frame / len));
  const w = from.w + (to.w - from.w) * t;
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t;
  const s = SOCIAL_W / w;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 1440, height: 900, transformOrigin: "0 0", transform: `scale(${s}) translate(${-x}px, ${-y}px)` }}>
        <Take dir={src.dir} manifest={src.take} from={at} />
      </div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 80% at 50% 45%, transparent 55%, rgba(0,0,0,0.6) 100%)" }} />
    </AbsoluteFill>
  );
}

/** A take on the tilted plane. */
function IsoTake({ src, at, keys }: { src: Src; at: number; keys: MacroKey[] }) {
  return (
    <IsometricMacro keys={keys} look={{ fadeIn: 0, fadeOut: 0 }}>
      <Take dir={src.dir} manifest={src.take} from={at} />
    </IsometricMacro>
  );
}

/** A case study section on the tilted plane; children sit in its pixels. */
function IsoPage({ name, keys, children }: { name: string; keys: MacroKey[]; children?: React.ReactNode }) {
  const s = R[name];
  return (
    <IsometricMacro keys={keys} plane={{ width: s.width, height: s.height }} look={{ fadeIn: 0, fadeOut: 0, tiltX: 46, turnZ: -24, maxBlur: 10, focusBand: 0.2 }}>
      <AbsoluteFill style={{ backgroundColor: "#070707" }}>
        <Img src={staticFile(`social/kushari/${name}.png`)} style={{ width: "100%", height: "100%" }} />
        {children}
      </AbsoluteFill>
    </IsometricMacro>
  );
}

type Region = { x: number; y: number; w: number };

/** A case study section, flat, under a camera that eases between regions. */
function FlatPage({ name, keys, children }: { name: string; keys: { f: number; r: Region }[]; children?: React.ReactNode }) {
  const frame = useCurrentFrame();
  const s = R[name];
  let r = keys[keys.length - 1].r;
  if (frame <= keys[0].f) r = keys[0].r;
  else
    for (let i = 1; i < keys.length; i++) {
      if (frame <= keys[i].f) {
        const a = keys[i - 1];
        const b = keys[i];
        const t = curve((frame - a.f) / (b.f - a.f));
        r = { x: a.r.x + (b.r.x - a.r.x) * t, y: a.r.y + (b.r.y - a.r.y) * t, w: a.r.w + (b.r.w - a.r.w) * t };
        break;
      }
    }
  const scale = SOCIAL_W / r.w;
  return (
    <AbsoluteFill style={{ backgroundColor: "#070707", overflow: "hidden" }}>
      <div style={{ position: "absolute", width: s.width, height: s.height, transformOrigin: "0 0", transform: `scale(${scale}) translate(${-r.x}px, ${-r.y}px)` }}>
        <Img src={staticFile(`social/kushari/${name}.png`)} style={{ width: "100%", height: "100%" }} />
        {children}
      </div>
    </AbsoluteFill>
  );
}

/** Dims everything but one rect, softly, between two frames. */
function Spotlight({ rect, from, to }: { rect: Rect; from: number; to: number }) {
  const frame = useCurrentFrame();
  const k = interpolate(frame, [from, from + 36, to - 24, to], [0, 1, 1, 0], { ...clamp, easing: curve });
  const pad = 10;
  return (
    <div
      style={{
        position: "absolute",
        left: rect.x - pad,
        top: rect.y - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
        borderRadius: 10,
        boxShadow: `0 0 0 4000px rgba(7,7,7,${0.66 * k})`,
      }}
    />
  );
}

/** A chapter's recorded run, laid into the page's app frame. */
function RunInFrame({ frame, src, from }: { frame: Rect; src: Src; from: number }) {
  return (
    <div style={{ position: "absolute", left: frame.x + 1, top: frame.y + 1, width: frame.width - 2, height: frame.height - 2, borderRadius: 15, overflow: "hidden" }}>
      <Take dir={src.dir} manifest={src.take} from={from} />
    </div>
  );
}

function EndCard() {
  const frame = useCurrentFrame();
  const rise = (start: number) => ({
    opacity: interpolate(frame, [start, start + 30], [0, 1], clamp),
    transform: `translateY(${interpolate(frame, [start, start + 36], [14, 0], { ...clamp, easing: curve })}px)`,
  });
  return (
    <AbsoluteFill style={{ backgroundColor: BG, justifyContent: "center", padding: "0 100px", fontFamily: FONT }}>
      <div style={{ ...rise(8), fontSize: 24, letterSpacing: "0.24em", textTransform: "uppercase", color: "rgba(255,255,255,0.42)" }}>
        Case study · in progress
      </div>
      <div style={{ ...rise(20), marginTop: 26, fontSize: 140, fontWeight: 600, letterSpacing: "-0.03em", color: "#fff" }}>Kushari</div>
      <div style={{ ...rise(34), marginTop: 22, fontSize: 42, lineHeight: 1.25, color: "rgba(255,255,255,0.75)" }}>
        The operating system for crypto finance teams.
      </div>
    </AbsoluteFill>
  );
}

// ── The cut ───────────────────────────────────────────────────────────────

const mark = (src: Src, name: string) => markFrame(src.take, name);
const ch4 = R["chapter-04"];
const dec = R.decisions;

type Scene = { len: number; render: (len: number) => React.ReactNode };

const scenes: Scene[] = [
  // The question it started from.
  {
    len: 170,
    render: () => (
      <TypeCard
        label="Kushari · case study"
        lines={[{ text: "What would a" }, { text: "finance team need" }, { text: "to see before they", dim: true }, { text: "trust a spend?", dim: true }]}
      />
    ),
  },
  // The case study, on a tilted plane: its title and mission.
  {
    len: 150,
    render: (len) => (
      <IsoPage
        name="hero"
        keys={[
          { frame: 0, x: 170, y: 130, zoom: 2.3 },
          { frame: len, x: 330, y: 150, zoom: 2.45 },
        ]}
      />
    ),
  },
  // The answer.
  {
    len: 150,
    render: () => <TypeCard lines={[{ text: "Not a better send flow.", dim: true }, { text: "A review step." }]} />,
  },
  // Proof, from the real app. 01: an identity becomes a coin.
  {
    len: 150,
    render: (len) => (
      <AbsoluteFill>
        <IsoTake
          src={O}
          at={mark(O, "Save identity") - 10}
          keys={[
            { frame: 0, x: 280, y: 560, zoom: 1.6 },
            { frame: len, x: 300, y: 600, zoom: 1.75 },
          ]}
        />
        <Caption n="01" name="Onboarding" />
      </AbsoluteFill>
    ),
  },
  // 02: the second factor, then 3 of 3 signed.
  {
    len: 170,
    render: (len) => (
      <AbsoluteFill>
        <FlatTake src={P} at={mark(P, "Approve with 2FA") + 90} from={{ x: 860, y: 240, w: 520 }} to={{ x: 880, y: 250, w: 500 }} len={len} />
        <Caption n="02" name="Proposals" />
      </AbsoluteFill>
    ),
  },
  // 03: reclassified in finance's words.
  {
    len: 150,
    render: (len) => (
      <AbsoluteFill>
        <IsoTake
          src={T}
          at={mark(T, "Speak finance") + 30}
          keys={[
            { frame: 0, x: 1210, y: 330, zoom: 2.1 },
            { frame: len, x: 1250, y: 360, zoom: 2.3 },
          ]}
        />
        <Caption n="03" name="Transactions" />
      </AbsoluteFill>
    ),
  },
  // 04: the policy's threshold, 3 to 4.
  {
    len: 170,
    render: (len) => (
      <AbsoluteFill>
        <FlatTake src={W} at={mark(W, "Change the rule") + 190} from={{ x: 300, y: 440, w: 368 }} to={{ x: 300, y: 450, w: 360 }} len={len} />
        <Caption n="04" name="Wallets" />
      </AbsoluteFill>
    ),
  },
  // Decisions come with their cost.
  {
    len: 140,
    render: () => <TypeCard lines={[{ text: "Every decision," }, { text: "with what it cost.", dim: true }]} />,
  },
  {
    len: 220,
    render: () => {
      const y = dec.height / 2 + 15 - (390 * ASPECT) / 2;
      const r = { x: -35, y, w: 390 };
      return (
        <FlatPage name="decisions" keys={[{ f: 0, r }, { f: 220, r: { x: -30, y: y + 6, w: 380 } }]}>
          <Spotlight rect={dec.parts.cost1} from={40} to={260} />
        </FlatPage>
      );
    },
  },
  // The case study plays the real app.
  {
    len: 200,
    render: (len) => (
      <IsoPage
        name="chapter-04"
        keys={[
          { frame: 0, x: 500, y: 430, zoom: 0.98 },
          { frame: len, x: 560, y: 480, zoom: 1.08 },
        ]}
      >
        <RunInFrame frame={ch4.parts.frame} src={W} from={mark(W, "Deposit and send") + 40} />
      </IsoPage>
    ),
  },
  { len: 220, render: () => <EndCard /> },
];

/** Each scene crossfades over the one before; the first and last meet black for the loop. */
function Fade({ len, first, last, children }: { len: number; first: boolean; last: boolean; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const o = interpolate(frame, last ? [0, OVERLAP, len - 20, len] : [0, first ? 1 : OVERLAP], last ? [0, 1, 1, 0] : [first ? 1 : 0, 1], clamp);
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
}

const starts = scenes.reduce<number[]>((acc, s, i) => [...acc, i === 0 ? 0 : acc[i - 1] + scenes[i - 1].len - OVERLAP], []);
export const kushariSocialDuration = starts[starts.length - 1] + scenes[scenes.length - 1].len;

export function KushariSocial() {
  const [handle] = useState(() => delayRender("font"));
  useEffect(() => {
    const font = new FontFace("Tasa", `url(${staticFile("social/TASAOrbiter.ttf")})`);
    font
      .load()
      .then((f) => {
        document.fonts.add(f);
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [handle]);
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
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
