import manifest from "../../public/takes/kushari-wallets/manifest.json";
import { LaunchCut, launchCutDuration, type Beat } from "../LaunchCut";
import { markFrame, type TakeManifest } from "../Take";

// Card preview for Chapter 04, cut like the other cards and mixing shot styles:
// the vaults (isometric), a pan across the snapshot, the deposit QR (isometric),
// a pan along the policy's approvers, the threshold raised (isometric), the
// changed rule held, a tracked wallet's name and total (isometric), and a
// pull-back to the whole tracked wallet.
//
// Beats are placed by the take's step marks, so they follow a re-recording.

const take = manifest as TakeManifest;
const mark = (name: string) => markFrame(take, name);

const beats: Beat[] = [
  // Vaults: three MPC wallets side by side.
  {
    kind: "iso",
    at: mark("Two ways to operate") + 120,
    length: 150,
    keys: (n) => [
      { frame: 0, x: 760, y: 215, zoom: 1.45 },
      { frame: n, x: 900, y: 225, zoom: 1.55 },
    ],
  },
  // Proposed, available, total.
  {
    kind: "flat",
    at: mark("The snapshot") + 90,
    length: 150,
    from: { x: 320, y: 120, width: 520 },
    to: { x: 600, y: 120, width: 520 },
  },
  // Make deposit: the QR and address.
  {
    kind: "iso",
    at: mark("Deposit and send") + 90,
    length: 140,
    keys: (n) => [
      { frame: 0, x: 700, y: 360, zoom: 1.35 },
      { frame: n, x: 730, y: 400, zoom: 1.5 },
    ],
  },
  // The policy: who must sign, panned along the approvers.
  {
    kind: "flat",
    at: mark("The policy") + 130,
    length: 160,
    from: { x: 330, y: 250, width: 580 },
    to: { x: 740, y: 250, width: 580 },
  },
  // The threshold: 3, the menu, 4.
  {
    kind: "iso",
    at: mark("Change the rule") + 180,
    length: 160,
    keys: (n) => [
      { frame: 0, x: 500, y: 740, zoom: 1.8 },
      { frame: n, x: 480, y: 760, zoom: 1.95 },
    ],
  },
  // The rule as it now stands: 4 of 6, $10,000 a transaction. Held, with a
  // slow push.
  {
    kind: "flat",
    at: mark("A tracked wallet") - 40,
    hold: true,
    length: 150,
    from: { x: 330, y: 300, width: 760 },
    to: { x: 335, y: 310, width: 620 },
  },
  // A tracked wallet: its name and total, nothing to propose.
  {
    kind: "iso",
    at: mark("A tracked wallet") + 200,
    length: 130,
    keys: (n) => [
      { frame: 0, x: 420, y: 140, zoom: 2.0 },
      { frame: n, x: 450, y: 160, zoom: 2.15 },
    ],
  },
  // Back to the whole tracked wallet.
  {
    kind: "flat",
    at: mark("A tracked wallet") + 260,
    length: 170,
    from: { x: 420, y: 20, width: 520 },
    to: { x: 0, y: 0, width: 1440 },
  },
];

export const kushariWalletsCardDuration = launchCutDuration(beats);

export function KushariWalletsCard() {
  return <LaunchCut dir="takes/kushari-wallets" take={take} beats={beats} />;
}
