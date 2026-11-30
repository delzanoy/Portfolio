import { AbsoluteFill } from "remotion";
import manifest from "../../public/takes/kushari-transactions/manifest.json";
import { Camera, type Shot } from "../Camera";
import { Take, endFrame, markFrame, type TakeManifest } from "../Take";

// Chapter 04 — Transactions. One continuous take of the autopilot: the ledger's
// columns, a sent payment's approval trail, reclassified in finance's words,
// found again by those words, and exported.
// Slow push-ins on the columns, the trail, the classification, the search and Export.

const take = manifest as TakeManifest;
const mark = (name: string) => markFrame(take, name);
export const TAIL = 45; // hold on the list before the loop restarts
export const kushariTransactionsDuration = endFrame(take) + TAIL;

const shots: Shot[] = [
  {
    // The columns, read left to right.
    from: mark("The ledger") + 60,
    to: mark("Who and why") - 10,
    focus: { x: 330, y: 150, width: 1060 },
    ease: 80,
  },
  {
    // Initiated, Approved, Executed: who moved the money.
    from: mark("Who and why") + 60,
    to: mark("Speak finance") - 10,
    focus: { x: 330, y: 230, width: 820 },
    ease: 84,
  },
  {
    // Bug Bounty becomes Security Audit.
    from: mark("Speak finance") + 10,
    to: mark("Find it") - 10,
    focus: { x: 1440 - 720, y: 180, width: 720 },
    ease: 84,
  },
  {
    // Search by those words; the list narrows to them.
    from: mark("Find it") + 10,
    to: mark("Hand off") - 10,
    focus: { x: 320, y: 20, width: 1080 },
    ease: 80,
  },
  {
    // Export CSV.
    from: mark("Hand off") + 10,
    to: endFrame(take) - 20,
    focus: { x: 1440 - 640, y: 0, width: 640 },
    ease: 70,
  },
];

export function KushariTransactions() {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Camera shots={shots}>
        <Take dir="takes/kushari-transactions" manifest={take} />
      </Camera>
    </AbsoluteFill>
  );
}
