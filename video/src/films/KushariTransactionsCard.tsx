import manifest from "../../public/takes/kushari-transactions/manifest.json";
import { LaunchCut, launchCutDuration, type Beat } from "../LaunchCut";
import { markFrame, type TakeManifest } from "../Take";

// Card preview for Chapter 03, cut like the Proposals card: the columns, the
// approval trail, the reclassification, the search and Export, each one slow
// move. It ends on a slow pan down the Type column of the full list, so
// Received, Sent and Interacted register.
//
// Beats are placed by the take's step marks, so they follow a re-recording.

const take = manifest as TakeManifest;
const mark = (name: string) => markFrame(take, name);

const beats: Beat[] = [
  // The cursor reads along the columns.
  {
    kind: "iso",
    at: mark("The ledger") + 150,
    length: 160,
    keys: (n) => [
      { frame: 0, x: 560, y: 230, zoom: 1.7 },
      { frame: n, x: 980, y: 230, zoom: 1.8 },
    ],
  },
  // Initiated, Approved, Executed.
  {
    kind: "flat",
    at: mark("Who and why") + 170,
    length: 150,
    from: { x: 300, y: 240, width: 760 },
    to: { x: 325, y: 262, width: 660 },
  },
  // "Secu", then Security Audit.
  {
    kind: "iso",
    at: mark("Speak finance") + 50,
    length: 140,
    keys: (n) => [
      { frame: 0, x: 1230, y: 340, zoom: 2.0 },
      { frame: n, x: 1270, y: 370, zoom: 2.2 },
    ],
  },
  // Searched by those words; pulling back, the list is only them.
  {
    kind: "flat",
    at: mark("Find it") + 40,
    length: 150,
    from: { x: 320, y: 20, width: 820 },
    to: { x: 320, y: 20, width: 1100 },
  },
  // Export CSV.
  {
    kind: "iso",
    at: mark("Hand off") + 20,
    length: 110,
    keys: (n) => [
      { frame: 0, x: 1290, y: 76, zoom: 2.4 },
      { frame: n, x: 1320, y: 72, zoom: 2.6 },
    ],
  },
  // The Type column, top to bottom: Received, Sent, Interacted.
  {
    kind: "flat",
    at: mark("The ledger") + 2,
    hold: true,
    length: 200,
    from: { x: 330, y: 200, width: 430 },
    to: { x: 330, y: 560, width: 430 },
  },
];

export const kushariTransactionsCardDuration = launchCutDuration(beats);

export function KushariTransactionsCard() {
  return <LaunchCut dir="takes/kushari-transactions" take={take} beats={beats} />;
}
