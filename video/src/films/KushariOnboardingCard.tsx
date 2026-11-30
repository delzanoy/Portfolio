import manifest from "../../public/takes/kushari-onboarding/manifest.json";
import { IsometricMacro, type MacroKey } from "../IsometricMacro";
import { Take, markFrame, type TakeManifest } from "../Take";

// Card preview for Chapter 01: an isometric macro of the identity forge, from
// the name being typed through the coin flip. Loops on the case-study card.

const take = manifest as TakeManifest;
const FROM = markFrame(take, "Type your name");
const TO = markFrame(take, "Name the workspace") - 90; // before the panel moves on
export const kushariOnboardingCardDuration = TO - FROM;

const typingEnds = markFrame(take, "Save identity") - FROM;

// Camera, in app CSS px: drift along the name as it's typed, then settle on the coin.
const keys: MacroKey[] = [
  { frame: 0, x: 200, y: 560, zoom: 1.5 },
  { frame: typingEnds, x: 330, y: 590, zoom: 1.6 },
  { frame: typingEnds + 120, x: 262, y: 650, zoom: 1.75 },
  { frame: kushariOnboardingCardDuration, x: 252, y: 662, zoom: 1.85 },
];

export function KushariOnboardingCard() {
  return (
    <IsometricMacro keys={keys}>
      <Take dir="takes/kushari-onboarding" manifest={take} from={FROM} />
    </IsometricMacro>
  );
}
