import colorsManifest from "../../public/takes/tokens-colors/manifest.json";
import depthManifest from "../../public/takes/tokens-depth/manifest.json";
import heroManifest from "../../public/takes/tokens-hero/manifest.json";
import motionManifest from "../../public/takes/tokens-motion/manifest.json";
import typeManifest from "../../public/takes/tokens-type/manifest.json";
import { LaunchCut, launchCutDuration, type Beat, type Source } from "../LaunchCut";
import { markFrame, type TakeManifest } from "../Take";

// Cover for the Tokens card on the homepage. One calm loop through the design
// system's documentation page, alternating straight-on crops (one slow push or
// pan each) with isometric macros, and a closing pull-back to the whole page:
//   1 flat push   a swatch scale, one swatch copied (the poster is taken here)
//   2 isometric   the colour families, going down
//   3 flat pan    the three type families, left to right
//   4 isometric   the brand glows
//   5 flat push   the calibrated easing curves
//   6 isometric   the contrast card
//   7 pull-back   from the title out to the whole page
// No text on top and no sound: the card says what it is underneath.
//
// Rendered at 16:10 (the take's own shape) and small, 1440×900: the card shows it
// at most ~664 CSS px wide, so this is crisp on a 2x screen, and `object-cover`
// trims a sliver off each side to fit the card's 2000:1366 frame.

const colors: Source = { dir: "takes/tokens-colors", take: colorsManifest as TakeManifest };
const type: Source = { dir: "takes/tokens-type", take: typeManifest as TakeManifest };
const depth: Source = { dir: "takes/tokens-depth", take: depthManifest as TakeManifest };
const motion: Source = { dir: "takes/tokens-motion", take: motionManifest as TakeManifest };
const hero: Source = { dir: "takes/tokens-hero", take: heroManifest as TakeManifest };
const mark = (s: Source, name: string) => markFrame(s.take, name);

const beats: Beat[] = [
  {
    src: colors,
    kind: "flat",
    at: mark(colors, "scales"),
    length: 140,
    from: { x: 380, y: 235, width: 780 },
    to: { x: 560, y: 262, width: 430 },
  },
  {
    src: colors,
    kind: "iso",
    // The first scroll has settled here, on Danger and Success
    at: mark(colors, "down") + 210,
    length: 100,
    keys: (n) => [
      { frame: 0, x: 760, y: 300, zoom: 1.9 },
      { frame: n, x: 860, y: 380, zoom: 2.0 },
    ],
  },
  {
    src: type,
    kind: "flat",
    at: mark(type, "families") + 20,
    length: 130,
    from: { x: 372, y: 215, width: 700 },
    to: { x: 640, y: 215, width: 700 },
  },
  {
    src: depth,
    kind: "iso",
    at: mark(depth, "glows") + 190,
    length: 110,
    keys: (n) => [
      { frame: 0, x: 640, y: 380, zoom: 2.1 },
      { frame: n, x: 860, y: 420, zoom: 2.2 },
    ],
  },
  {
    src: motion,
    kind: "flat",
    at: mark(motion, "motion") + 40,
    length: 140,
    from: { x: 700, y: 215, width: 640 },
    to: { x: 872, y: 262, width: 440 },
  },
  {
    src: motion,
    kind: "iso",
    at: mark(motion, "wcag") + 175,
    length: 100,
    keys: (n) => [
      { frame: 0, x: 760, y: 380, zoom: 2.0 },
      { frame: n, x: 900, y: 400, zoom: 2.1 },
    ],
  },
  {
    src: hero,
    kind: "flat",
    at: 190,
    length: 170,
    from: { x: 400, y: 215, width: 520 },
    to: { x: 0, y: 0, width: 1440 },
  },
];

export const tokensCoverDuration = launchCutDuration(beats);

export function TokensCover() {
  return <LaunchCut beats={beats} />;
}
