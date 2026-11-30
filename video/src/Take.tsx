import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";

// A raw take from the autopilot capture: one image per output frame at 60fps,
// already re-timed to the app's own clock, so playback is frame-exact.
export interface TakeManifest {
  fps: number;
  width: number;
  height: number;
  frames: string[];
  marks: { event: string; name: string | null; frame: number }[];
}

export function Take({ dir, manifest, from = 0, hold = false }: { dir: string; manifest: TakeManifest; from?: number; hold?: boolean }) {
  const frame = useCurrentFrame();
  // hold: stay on the frame at `from`, for a camera move over a still moment.
  const i = Math.min(manifest.frames.length - 1, Math.max(0, (hold ? 0 : frame) + from));
  return (
    <AbsoluteFill>
      <Img src={staticFile(`${dir}/frames/${manifest.frames[i]}`)} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
}

/** Frame at which a step starts, so edits follow the take if it is re-recorded. */
export function markFrame(manifest: TakeManifest, name: string): number {
  const mark = manifest.marks.find((m) => m.event === "step" && m.name === name);
  if (!mark) throw new Error(`No step "${name}" in take`);
  return mark.frame;
}

export function endFrame(manifest: TakeManifest): number {
  return manifest.marks.find((m) => m.event === "done")?.frame ?? manifest.frames.length - 1;
}
