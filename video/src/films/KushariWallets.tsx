import { AbsoluteFill } from "remotion";
import manifest from "../../public/takes/kushari-wallets/manifest.json";
import { Camera, type Shot } from "../Camera";
import { Take, endFrame, markFrame, type TakeManifest } from "../Take";

// Chapter 04 — Wallets. One continuous take of the autopilot: vaults, safes and
// tracked wallets; a vault's snapshot; deposit; previews of its proposals,
// assets and transactions; its policy, and the rule changed; and a tracked
// wallet, only watched.
// Slow push-ins on the snapshot, the deposit, the previews, the policy and the
// tracked wallet.

const take = manifest as TakeManifest;
const mark = (name: string) => markFrame(take, name);
export const TAIL = 45; // hold on the tracked wallet before the loop restarts
export const kushariWalletsDuration = endFrame(take) + TAIL;

const shots: Shot[] = [
  {
    // Vaults, the Safe, and tracked wallets beneath.
    from: mark("Two ways to operate") + 60,
    to: mark("The snapshot") - 10,
    focus: { x: 320, y: 100, width: 1080 },
    ease: 80,
  },
  {
    // Proposed, available, total.
    from: mark("The snapshot") + 70,
    to: mark("Deposit and send") - 10,
    focus: { x: 320, y: 110, width: 760 },
    ease: 84,
  },
  {
    // The address and QR.
    from: mark("Deposit and send") + 40,
    to: mark("Previews") - 120,
    focus: { x: 290, y: 80, width: 860 },
    ease: 80,
  },
  {
    // Proposals, assets, transactions.
    from: mark("Previews") + 10,
    to: mark("The policy") - 10,
    focus: { x: 320, y: 150, width: 1080 },
    ease: 84,
  },
  {
    // The policy, then the rule changed in place: 3 of 6 becomes 4 of 6,
    // $5,000 a transaction becomes $10,000. One held frame for both, so the
    // edits read against the same layout.
    from: mark("The policy") + 80,
    to: mark("A tracked wallet") - 10,
    focus: { x: 330, y: 300, width: 1060 },
    ease: 84,
  },
  {
    // A tracked wallet: a total, its assets and transactions.
    from: mark("A tracked wallet") + 110,
    to: endFrame(take) - 20,
    focus: { x: 320, y: 20, width: 760 },
    ease: 80,
  },
];

export function KushariWallets() {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Camera shots={shots}>
        <Take dir="takes/kushari-wallets" manifest={take} />
      </Camera>
    </AbsoluteFill>
  );
}
