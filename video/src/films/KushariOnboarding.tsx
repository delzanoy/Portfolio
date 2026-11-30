import { AbsoluteFill } from "remotion";
import manifest from "../../public/takes/kushari-onboarding/manifest.json";
import { Camera, type Shot } from "../Camera";
import { Take, endFrame, markFrame, type TakeManifest } from "../Take";

// Chapter 01 — Onboarding. One continuous take of the autopilot, with two slow
// push-ins: on the identity forge (name → coin flip) and on the workspace step.

const take = manifest as TakeManifest;
export const TAIL = 45; // hold on the payoff before the loop restarts
export const kushariOnboardingDuration = endFrame(take) + TAIL;

const shots: Shot[] = [
  {
    // From the name being typed, through the coin flip, until the panel moves on.
    from: markFrame(take, "Type your name") - 30,
    to: markFrame(take, "Name the workspace") - 70,
    focus: { x: 0, y: 900 - 643, width: 1029 },
    ease: 60,
  },
  {
    // Workspace name typed where the switcher lives, and the tooltip beside it.
    from: markFrame(take, "Name the workspace") - 20,
    to: markFrame(take, "Meet the wallets") + 20,
    focus: { x: 0, y: 0, width: 900 },
    ease: 54,
  },
];

export function KushariOnboarding() {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Camera shots={shots}>
        <Take dir="takes/kushari-onboarding" manifest={take} />
      </Camera>
    </AbsoluteFill>
  );
}
