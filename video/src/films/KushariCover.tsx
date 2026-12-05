import onboardingManifest from "../../public/takes/kushari-onboarding/manifest.json";
import proposalsManifest from "../../public/takes/kushari-proposals/manifest.json";
import transactionsManifest from "../../public/takes/kushari-transactions/manifest.json";
import { LaunchCut, launchCutDuration, type Beat, type Source } from "../LaunchCut";
import { markFrame, type TakeManifest } from "../Take";

// Cover for the Kushari case study (the homepage card). One calm loop through
// the product that alternates shot styles: straight-on crops with one slow push
// or pan, isometric macros, and a closing pull-back to the whole app.
//   1 flat push   your name on the identity card (the poster is taken here)
//   2 isometric   the coin it becomes
//   3 flat pan    the sidebar, top to bottom, easing back to your avatar
//   4 isometric   "Transfer proposed"
//   5 flat pan    the review, across who has signed
//   6 isometric   a payment filed under Security Audit
//   7 pull-back   from the Security Audit tags out to the whole app
// No text on top: the card says what it is underneath.
//
// Rendered at 16:10; the card's 2000:1366 frame crops a sliver off each side.

const onboarding: Source = { dir: "takes/kushari-onboarding", take: onboardingManifest as TakeManifest };
const proposals: Source = { dir: "takes/kushari-proposals", take: proposalsManifest as TakeManifest };
const transactions: Source = { dir: "takes/kushari-transactions", take: transactionsManifest as TakeManifest };
const mark = (s: Source, name: string) => markFrame(s.take, name);

// Zooms are output px per app px; the card cuts were 960 wide, this is 1600.
const K = 1600 / 960;

const beats: Beat[] = [
  {
    src: onboarding,
    kind: "flat",
    at: mark(onboarding, "Type your name") + 60,
    length: 140,
    from: { x: 30, y: 330, width: 660 },
    to: { x: 45, y: 360, width: 560 },
  },
  {
    src: onboarding,
    kind: "iso",
    at: mark(onboarding, "Save identity") + 30,
    length: 110,
    keys: (n) => [
      { frame: 0, x: 262, y: 650, zoom: 1.75 * K },
      { frame: n, x: 252, y: 662, zoom: 1.85 * K },
    ],
  },
  {
    src: transactions,
    kind: "flat",
    at: mark(transactions, "The ledger") + 60,
    length: 180,
    from: { x: 0, y: 0, width: 560 },
    to: { x: 0, y: 300, width: 960 },
  },
  {
    src: proposals,
    kind: "iso",
    at: mark(proposals, "In the queue") - 130,
    length: 120,
    keys: (n) => [
      { frame: 0, x: 640, y: 225, zoom: 1.8 * K },
      { frame: n, x: 760, y: 255, zoom: 1.92 * K },
    ],
  },
  {
    src: proposals,
    kind: "flat",
    at: mark(proposals, "Read the policy") + 100,
    length: 150,
    from: { x: 30, y: 330, width: 640 },
    to: { x: 400, y: 330, width: 640 },
  },
  {
    src: transactions,
    kind: "iso",
    at: mark(transactions, "Speak finance") + 50,
    length: 130,
    keys: (n) => [
      { frame: 0, x: 1230, y: 340, zoom: 2.0 * K },
      { frame: n, x: 1270, y: 370, zoom: 2.2 * K },
    ],
  },
  {
    src: transactions,
    kind: "flat",
    at: mark(transactions, "Find it") + 160,
    length: 190,
    from: { x: 1040, y: 380, width: 420 },
    to: { x: 0, y: 0, width: 1440 },
  },
];

export const kushariCoverDuration = launchCutDuration(beats);

export function KushariCover() {
  return <LaunchCut beats={beats} />;
}
