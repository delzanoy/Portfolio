import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from "remotion";
import { IsometricMacro, type MacroKey } from "./IsometricMacro";
import { Take, type TakeManifest } from "./Take";

// A card preview cut like a launch film: a few beats of a take, close flat crops
// alternating with isometric shots, each with one slow move, crossfading into
// each other. The first and last beats meet black, so the card loops cleanly.

const APP_W = 1440;
const APP_H = 900;
export const OVERLAP = 10; // frames each beat crossfades over the one before
const ease = Easing.bezier(0.45, 0, 0.55, 1);

export type Region = { x: number; y: number; width: number };

/** Which recorded take a beat is cut from. */
export type Source = { dir: string; take: TakeManifest };

export type Beat = (
  | { kind: "flat"; at: number; length: number; from: Region; to: Region; hold?: boolean }
  | { kind: "iso"; at: number; length: number; keys: (length: number) => MacroKey[] }
) & { src?: Source };

const startsOf = (beats: Beat[]) =>
  beats.reduce<number[]>((acc, b, i) => {
    acc.push(i === 0 ? 0 : acc[i - 1] + beats[i - 1].length - OVERLAP);
    return acc;
  }, []);

export function launchCutDuration(beats: Beat[]) {
  const starts = startsOf(beats);
  return starts[starts.length - 1] + beats[beats.length - 1].length;
}

/** A flat crop of the take that eases from one region to another. */
function Flat({
  dir,
  take,
  at,
  from,
  to,
  length,
  hold,
}: {
  dir: string;
  take: TakeManifest;
  at: number;
  from: Region;
  to: Region;
  length: number;
  hold?: boolean;
}) {
  const frame = useCurrentFrame();
  const t = ease(Math.min(1, frame / length));
  const w = from.width + (to.width - from.width) * t;
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t;
  const h = w * (APP_H / APP_W);
  const cx = Math.min(Math.max(x, 0), APP_W - w);
  const cy = Math.min(Math.max(y, 0), APP_H - h);
  const s = APP_W / w;
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#000" }}>
      <AbsoluteFill
        style={{
          transformOrigin: "0 0",
          transform: `scale(${s}) translate(${(-cx / APP_W) * 100}%, ${(-cy / APP_H) * 100}%)`,
        }}
      >
        <Take dir={dir} manifest={take} from={at} hold={hold} />
      </AbsoluteFill>
      {/* The same edge darkening the isometric shots have, so the cut stays one film. */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 75% at 50% 50%, transparent 55%, rgba(0,0,0,0.55) 100%)" }} />
    </AbsoluteFill>
  );
}

/** Each beat fades in over the one before it; the first and last meet black for the loop. */
function Fade({ first, last, length, children }: { first: boolean; last: boolean; length: number; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const fadeIn = first ? 14 : OVERLAP;
  const opacity = interpolate(
    frame,
    last ? [0, fadeIn, length - 18, length] : [0, fadeIn],
    last ? [0, 1, 1, 0] : [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
}

/** Beats come from `dir`/`take` unless a beat names its own source. */
export function LaunchCut({ dir, take, beats }: { dir?: string; take?: TakeManifest; beats: Beat[] }) {
  const starts = startsOf(beats);
  return (
    <AbsoluteFill style={{ backgroundColor: "#030303" }}>
      {beats.map((b, i) => {
        const src = b.src ?? (dir && take ? { dir, take } : null);
        if (!src) throw new Error(`LaunchCut: beat ${i} has no take`);
        return (
          <Sequence key={i} from={starts[i]} durationInFrames={b.length}>
            <Fade first={i === 0} last={i === beats.length - 1} length={b.length}>
              {b.kind === "flat" ? (
                <Flat dir={src.dir} take={src.take} at={b.at} from={b.from} to={b.to} length={b.length} hold={b.hold} />
              ) : (
                <IsometricMacro keys={b.keys(b.length)} look={{ fadeIn: 0, fadeOut: 0 }}>
                  <Take dir={src.dir} manifest={src.take} from={b.at} />
                </IsometricMacro>
              )}
            </Fade>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
