import manifest from "../../public/takes/kushari-proposals/manifest.json";
import { LaunchCut, launchCutDuration, type Beat } from "../LaunchCut";
import { markFrame, type TakeManifest } from "../Take";

// Card preview for Chapter 02, cut like a launch film: a few beats of the take,
// close flat crops alternating with isometric shots, each with one slow move.
// Then three slow pans down the Status column, one per tab, so the statuses
// register. The whole flow is the autopilot's job; this is the trailer for it.
//
// Beats are placed by the take's step marks, so they follow a re-recording.

const take = manifest as TakeManifest;
const mark = (name: string) => markFrame(take, name);

// The Status column, panned top to bottom on a still of each tab.
const statusPan = (at: number): Beat => ({
  kind: "flat",
  at,
  hold: true,
  length: 120,
  from: { x: 1010, y: 190, width: 430 },
  to: { x: 1010, y: 420, width: 430 },
});

const beats: Beat[] = [
  // "Send tokens", pressed.
  {
    kind: "iso",
    at: mark("Send tokens") + 22,
    length: 110,
    keys: (n) => [
      { frame: 0, x: 1250, y: 78, zoom: 2.15 },
      { frame: n, x: 1300, y: 68, zoom: 2.4 },
    ],
  },
  // The address in, then the amount.
  {
    kind: "flat",
    at: mark("Propose the transfer") - 180,
    length: 120,
    from: { x: 560, y: 470, width: 700 },
    to: { x: 720, y: 490, width: 660 },
  },
  // "Transfer proposed".
  {
    kind: "iso",
    at: mark("In the queue") - 130,
    length: 110,
    keys: (n) => [
      { frame: 0, x: 640, y: 225, zoom: 1.8 },
      { frame: n, x: 760, y: 255, zoom: 1.92 },
    ],
  },
  // Show my actions: on the button, then back to see the queue narrow to you.
  {
    kind: "flat",
    at: mark("Show my actions") - 12,
    length: 130,
    from: { x: 1000, y: 0, width: 440 },
    to: { x: 560, y: 0, width: 880 },
  },
  // "3 of 3 signed. Ready to execute."
  {
    kind: "iso",
    at: mark("Approve with 2FA") + 275,
    length: 110,
    keys: (n) => [
      { frame: 0, x: 1020, y: 590, zoom: 1.6 },
      { frame: n, x: 1230, y: 618, zoom: 1.78 },
    ],
  },
  // Statuses: Needs approval (Actioned, No action, Action required)…
  statusPan(mark("Show my actions") - 30),
  // …Ready to execute (Ready, Executing, Awaiting nonce, Failed)…
  statusPan(mark("Ready to execute") + 90),
  // …and Discarded (Declined, Failed).
  statusPan(mark("Discarded") + 160),
];

export const kushariProposalsCardDuration = launchCutDuration(beats);

export function KushariProposalsCard() {
  return <LaunchCut dir="takes/kushari-proposals" take={take} beats={beats} />;
}
