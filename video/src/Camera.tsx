import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";

// A slow, steady camera over the take: holds wide, eases into a region, holds,
// eases back. Regions are in the app's CSS pixels (1440×900), so they stay
// valid at any render size.

export interface Shot {
  /** Frame the move in starts, and frame the move out ends. */
  from: number;
  to: number;
  /** Region to frame, in app CSS pixels. Aspect is kept from the canvas. */
  focus: { x: number; y: number; width: number };
  /** Length of each ease, in frames. */
  ease?: number;
}

const APP_W = 1440;
const APP_H = 900;
const curve = Easing.bezier(0.65, 0, 0.35, 1);

export function Camera({ shots, children }: { shots: Shot[]; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  let scale = 1;
  let tx = 0;
  let ty = 0;
  for (const shot of shots) {
    const e = shot.ease ?? 54;
    if (frame < shot.from || frame > shot.to) continue;
    const k = interpolate(frame, [shot.from, shot.from + e, shot.to - e, shot.to], [0, 1, 1, 0], {
      easing: curve,
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const target = APP_W / shot.focus.width;
    const s = 1 + (target - 1) * k;
    // Keep the region's top-left pinned as we zoom: translate in app units.
    const height = shot.focus.width * (APP_H / APP_W);
    const x = Math.min(Math.max(shot.focus.x, 0), APP_W - shot.focus.width);
    const y = Math.min(Math.max(shot.focus.y, 0), APP_H - height);
    scale = s;
    tx = -x * k;
    ty = -y * k;
  }
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#000" }}>
      <AbsoluteFill
        style={{
          transformOrigin: "0 0",
          transform: `scale(${scale}) translate(${(tx / APP_W) * 100}%, ${(ty / APP_H) * 100}%)`,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
