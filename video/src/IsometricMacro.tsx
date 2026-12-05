import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Isometric macro: the take laid on a plane tilted away from the camera, seen up
// close with a thin band of focus, a slow camera drift, vignette and grain.
// For card previews and teasers; text isn't meant to be read here.

const APP_W = 1440;
const APP_H = 900;

export interface MacroKey {
  /** Frame (in this composition) the camera reaches this point. */
  frame: number;
  /** Point on the app to centre on, in app CSS pixels. */
  x: number;
  y: number;
  /** Output pixels per app CSS pixel. */
  zoom: number;
}

export interface MacroLook {
  tiltX?: number; // degrees, how far the plane leans back
  turnZ?: number; // degrees, rotation of the plane on the table
  perspective?: number; // px
  /** Half-height of the sharp band, as a fraction of the frame. */
  focusBand?: number;
  /** Strongest blur at the frame's top and bottom edges, in output px. */
  maxBlur?: number;
  grain?: number; // 0..1 opacity
  fadeIn?: number; // frames
  fadeOut?: number; // frames
}

const ease = Easing.bezier(0.45, 0, 0.55, 1);

function camera(frame: number, keys: MacroKey[]) {
  if (frame <= keys[0].frame) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (frame <= b.frame) {
      const t = ease((frame - a.frame) / (b.frame - a.frame));
      return { frame, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, zoom: a.zoom + (b.zoom - a.zoom) * t };
    }
  }
  return keys[keys.length - 1];
}

function Plane({ keys, look, plane, children }: { keys: MacroKey[]; look: Required<MacroLook>; plane: { width: number; height: number }; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const cam = camera(frame, keys);
  const w = plane.width * cam.zoom;
  const h = plane.height * cam.zoom;
  const ox = cam.x * cam.zoom;
  const oy = cam.y * cam.zoom;
  return (
    <AbsoluteFill style={{ perspective: look.perspective, perspectiveOrigin: "50% 50%" }}>
      <div
        style={{
          position: "absolute",
          width: w,
          height: h,
          left: width / 2 - ox,
          top: height / 2 - oy,
          transformOrigin: `${ox}px ${oy}px`,
          transform: `rotateX(${look.tiltX}deg) rotateZ(${look.turnZ}deg)`,
          boxShadow: "0 0 0 1px rgba(255,255,255,0.06)",
          borderRadius: 18 * cam.zoom,
          overflow: "hidden",
          backgroundColor: "#000",
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
}

export function IsometricMacro({
  keys,
  look: lookIn = {},
  plane = { width: APP_W, height: APP_H },
  children,
}: {
  keys: MacroKey[];
  look?: MacroLook;
  /** Size of what lies on the plane, in its own CSS pixels (the app by default). */
  plane?: { width: number; height: number };
  children: React.ReactNode;
}) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const look: Required<MacroLook> = {
    tiltX: 52,
    turnZ: -30,
    perspective: 1800,
    focusBand: 0.14,
    maxBlur: 14,
    grain: 0.07,
    fadeIn: 14,
    fadeOut: 20,
    ...lookIn,
  };

  const b = look.focusBand;
  // Two blurred copies, each faded in further from the sharp middle band,
  // give a gradual falloff instead of a hard edge.
  const mask = (edge: number) =>
    `linear-gradient(to bottom, black 0%, transparent ${(0.5 - b - edge) * 100}%, transparent ${(0.5 + b + edge) * 100}%, black 100%)`;

  // No fades (0, 0) when a parent edit handles the transitions.
  const fade =
    look.fadeIn === 0 && look.fadeOut === 0
      ? 1
      : interpolate(
          frame,
          [0, Math.max(1, look.fadeIn), durationInFrames - Math.max(1, look.fadeOut), durationInFrames - 1],
          [0, 1, 1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        );

  return (
    <AbsoluteFill style={{ backgroundColor: "#030303" }}>
      <AbsoluteFill style={{ opacity: fade }}>
        <Plane keys={keys} look={look} plane={plane}>{children}</Plane>
        <AbsoluteFill style={{ filter: `blur(${look.maxBlur * 0.4}px)`, WebkitMaskImage: mask(0), maskImage: mask(0) }}>
          <Plane keys={keys} look={look} plane={plane}>{children}</Plane>
        </AbsoluteFill>
        <AbsoluteFill style={{ filter: `blur(${look.maxBlur}px)`, WebkitMaskImage: mask(0.12), maskImage: mask(0.12) }}>
          <Plane keys={keys} look={look} plane={plane}>{children}</Plane>
        </AbsoluteFill>
      </AbsoluteFill>

      {/* Vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 70% at 50% 50%, transparent 45%, rgba(0,0,0,0.72) 100%)" }} />

      {/* Grain: new noise every frame, very light */}
      <AbsoluteFill style={{ opacity: look.grain, mixBlendMode: "overlay" }}>
        <svg width="100%" height="100%">
          <filter id={`grain-${frame}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 97} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#grain-${frame})`} />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
