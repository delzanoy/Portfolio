import { AbsoluteFill } from "remotion";
import manifest from "../../public/takes/kushari-proposals/manifest.json";
import { Camera, type Shot } from "../Camera";
import { Take, endFrame, markFrame, type TakeManifest } from "../Take";

// Chapter 02 — Proposals. One continuous take of the autopilot: a transfer
// proposed from Send tokens, then one approved, executed, and one rejected.
// Slow push-ins on the recipient and amount, the new proposal in the queue,
// Show my actions, the signature, and the tabs as a proposal moves to Ready to execute.

const take = manifest as TakeManifest;
export const TAIL = 45; // hold on Discarded before the loop restarts
export const kushariProposalsDuration = endFrame(take) + TAIL;

const shots: Shot[] = [
  {
    // Pay to few: the pasted address and the amount.
    from: markFrame(take, "Recipient and amount") + 10,
    to: markFrame(take, "Propose the transfer") - 10,
    focus: { x: 420, y: 275, width: 1000 },
    ease: 84,
  },
  {
    // What you proposed, leading Needs approval.
    from: markFrame(take, "In the queue") - 10,
    to: markFrame(take, "Show my actions") + 4,
    focus: { x: 300, y: 130, width: 860 },
    ease: 80,
  },
  {
    // Show my actions: the queue narrows to what waits on you.
    from: markFrame(take, "Show my actions") + 6,
    to: markFrame(take, "Read the policy") - 10,
    focus: { x: 520, y: 0, width: 920 },
    ease: 70,
  },
  {
    // From Approve to "3 of 3 signed. Ready to execute."
    from: markFrame(take, "Approve with 2FA") - 10,
    to: markFrame(take, "Ready to execute") - 50,
    focus: { x: 1440 - 820, y: 900 - 512 - 60, width: 820 },
    ease: 84,
  },
  {
    // Counts move, the tab opens, and the proposal you signed leads it.
    from: markFrame(take, "Ready to execute") - 30,
    to: markFrame(take, "Execute") - 10,
    focus: { x: 300, y: 130, width: 860 },
    ease: 84,
  },
];

export function KushariProposals() {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Camera shots={shots}>
        <Take dir="takes/kushari-proposals" manifest={take} />
      </Camera>
    </AbsoluteFill>
  );
}
