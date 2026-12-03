# Kushari case study — plan

Status: all four chapters built (01 Onboarding, 02 Proposals, 03 Transactions, 04 Wallets): live autopilot embed plus film each. Four chapters in all. v1 and V2 are kept as preview pages.

## 1. What v1 has, and what carries over

v1 is a long read (about 1,200 lines of JSX). It argues well but makes the reader dig. It moves through Discovery, TL;DR, Challenges, the Gnosis Safe and MPC comparison, Problem, Solution approach, Terminology, Principles, Roles, Wallets, Proposals and Transactions. It has no onboarding.

| v1 section | In the new study |
|---|---|
| Discovery (tweet, MiCA, Vitalik links) + TL;DR | **Context**: three sentences and the two links |
| Challenges, Gnosis vs MPC pros/cons, gallery | One comparison row plus the exhibit "MPC is a UX unlock, not just a security model" |
| Problem + Solution approach (5 pillars) | **Problem**: one paragraph. The pillars become the touchpoint chapters |
| Terminology table | Dropped. Terms are explained where they first appear |
| Design principles (4) | Kept, one line each |
| Whale video + mission line | Kept as the hero line: *"Not a wallet, not a custody provider, but the operating system for crypto finance teams."* |
| Roles / governance table | Moves into chapter 02 (Proposals), where roles matter |
| Proposals, Transactions, Wallets + their exhibits | Chapters 02, 03, 04. Each exhibit line stays as that chapter's closing statement |

## 2. Structure: touchpoints in the order a user meets them

1. **Hero**: mission line, role (sole designer and builder), live demo link, design system link
2. **Context → Problem → Principles**: short
3. **Touchpoints.** Each chapter gets one hero film, two or three loop tiles, and one exhibit line.
   - **01 Onboarding** (built)
   - **02 Proposals** (built): Needs approval → sign with 2FA → Ready to execute → executed, and a rejection into Discarded. "Approve and execute" folded into this chapter. Moved ahead of Wallets: the workflow is the product's core.
   - **03 Transactions** (built): read the ledger, open a sent payment's approval trail, reclassify it, find it by search, export CSV
   - **04 Wallets** (built): vaults and safes, tracked beneath; the snapshot (proposed, available, total); deposit and send; previews of proposals, assets, transactions; the policy (approvers and threshold, limits), changed in place to 4 of 6 and $10,000; a tracked wallet, only watched
4. **System**: tokens and components, linking to `/designsystem/tokens`
5. **Close**: what I'd do next, and contact

Cover: the homepage card plays `public/media/kushari/cover.mp4` (Remotion `KushariCover`, 16s loop cut from all three takes, alternating shot styles: flat push on your name on the identity card, isometric coin, flat pan down the sidebar to your avatar, isometric Transfer proposed, flat pan across who has signed, isometric Security Audit, and a pull-back from the Security Audit tags to the whole app). Its poster `cover.jpg` is the name frame and the card's glow source. It loads once the card may play, plays only on screen, never for reduced motion.

Home: replaces V2 as the homepage case study. V2 is kept at `/preview/kushari-v2`, and v1 stays at `/preview/kushari-v1`.

## 3. Chapter 01: Onboarding

How it works in the app (`~/kushari-next`: `OnboardingShell.tsx`, `AvatarForge` in `Avatar.tsx`, `lib/onboarding.tsx`):

| Beat | What happens | Design point (to confirm in your words) |
|---|---|---|
| A. Enter | The app shrinks to 0.92 scale with rounded corners and a blur behind it (spring 300/32) | The product stays visible: you're setting up the room you're about to walk into, not a separate wizard |
| B. Identity | "Set your identity": pick a preset, drag or add pins on the mesh gradient, type your name, Save. The card morphs into a coin and flips into your avatar (about 1.4s) | Signers recognise each other in the approval queue. A generated avatar means there are never grey placeholder circles |
| C. Workspace | The name input sits exactly where the workspace switcher lives. The tooltip travels there (`layoutId` spring 240/28). Skip is allowed | The product teaches where things are by putting them there |
| D. Wallets gallery | Three cards: MPC Vault, Gnosis Safe, Tracked Wallet. "Finish Tour" | Sets up chapter 04 (Wallets): two custody models (MPC Vault, Gnosis Safe) plus watch-only tracked wallets |
| E. Payoff | The app scales back. Your avatar and workspace name are now in the sidebar | Everything you just made is in the product, instantly |

**Exhibit line (draft):** *"Onboarding asks two things, who you are and what your team is called, then shows you where the treasury will live."*

### Media for the chapter
- **Hero film**: one continuous take, beats A to E, about 25s, played back at real speed.
- **Tile 1, the forge**: a tight crop on the pin drag, name and coin flip. About 5s, loops.
- **Tile 2, place by placement**: the workspace input and the tooltip travelling. About 5s, loops.
- **Tile 3, payoff**: a still or short loop of the sidebar with the avatar and workspace.

## 3b. Chapter 02: Proposals

Starts on a wallet (Fundraiser, `/wallets/5`). About 80s.

| Beat | What happens in the run | Design point (to confirm in your words) |
|---|---|---|
| A. Propose | Send tokens: Ethereum, USDC, Pay to few, paste an address, 2500, note "Audit retainer, Q1.", Vendor Payment, Classify and submit. "Transfer proposed", then View in Proposals: it leads Needs approval as Actioned (1 of 3 signed) | Money leaves as a proposal, never as a transaction |
| B. Read the policy | Another proposal waits on you: wallet threshold (2/3), who signed, you "Reviewing" | You approve against the rule, not against a hash |
| C. Sign with 2FA | Note "Matches the invoice.", Approve, 2FA code, Confirm. "3 of 3 signed. Ready to execute." | Moving money takes two deliberate steps |
| D. Execute or discard | Ready to execute tab, the same proposal leads it; Execute → Executing → it leaves the list. A third is rejected and lands in Discarded | Every proposal ends somewhere you can find it |

Changes in `kushari-next` for this (real product behaviour, not demo-only):
- Send tokens' "Classify and submit" now creates a proposal (in memory, no backend) with your note, and the success screen offers "View in Proposals".
- Approve/Reject/Execute change the proposal's status in the list; tab counts follow; the proposal you acted on leads its new tab.
- The review uses the wallet's real threshold and signers (viewers excluded, named from the team as in Send tokens), resolves the recipient from the address book, shows the proposer's note, and shows Execute for ready proposals. Send tokens no longer counts viewers as approvers.
- Demo build only: real public figures in the sample data become fictional names (`scripts/demo-names.mjs`); the build fails if any are left.

## 3c. Chapter 03: Transactions

Starts on View all (`/transactions/view-all`). About 33s.

| Beat | What happens in the run | Design point (to confirm in your words) |
|---|---|---|
| A. The ledger | The cursor reads along the columns: Type & time, Wallet & Network, To/From, In, Out, Classification | Finance reads columns, not hashes |
| B. Who and why | The first Sent payment opens: Initiated, Approved, Executed, gas, hash | The approval trail travels with the money |
| C. Speak finance | Its classification chip: type "Secu", pick Security Audit | The books use the team's words |
| D. Find it | Search "Security Audit": the list narrows to 8, the reclassified payment among them | Classification is how you find things later |
| E. Hand off | Export CSV ("Exporting CSV") | What finance needs leaves in its own format |

All 88 sample transactions are already classified, so the run reclassifies one rather than filling a blank. Changes in `kushari-next`: capture hooks only, plus Export doesn't download a file while the autopilot plays (a visitor watching shouldn't get a CSV); it downloads normally once they take over.

Card: launch-style cut like Proposals (shared `video/src/LaunchCut.tsx`), ending on a slow pan down the Type column so Received, Sent and Interacted register.

## 3d. Chapter 04: Wallets

Starts on Wallets (`/wallets`). About 70s.

| Beat | What happens in the run | Design point (to confirm in your words) |
|---|---|---|
| A. Two ways to operate | The cursor reads Vaults (MPC), rests on Advertising, then the Gnosis Safe | Two custody models, one operating model |
| B. Watch only | Over Tracked Wallets | Watched wallets live alongside, apart |
| C. The snapshot | Opens Advertising: Proposed, Available, Total | Money promised to a proposal isn't spendable |
| D. Deposit and send | Make deposit (QR, address), closed; rests on Send tokens | Money comes in freely; it leaves only through approval |
| E. Previews | Proposals (Ready to execute), Assets, Transactions | A wallet's whole story on one page |
| F. The policy | Policy tab: "Requires 3 of 6 approvers", a glide across the approvers, then Limit per transaction ($5,000), Network limits, Asset limits (blocked OKB, FIL, NEAR) | Who must sign, how many, and within what limits: the rule lives with the money |
| G. Change the rule | As an admin, edits the approval policy: Threshold 3 → 4, Update ("Requires 4 of 6 approvers"); edits the limit, $5,000 → $10,000, Update | The rule is changed in place, where it applies |
| H. A tracked wallet | Back to Wallets, opens Operations (tracked): its Total only (nothing is proposed from it), Make deposit, Assets and Transactions | Watching is not operating |

Changes in `kushari-next`: a wallet's own proposals and transactions are now priced (they carried asset ids only, so Proposed read $0.00 and Outgoing showed $0.00). Assets that migrated to a new token (MATIC → POL, MKR → SKY) are priced through their successor at the swap rate. A tracked wallet's snapshot shows Total only: nothing is proposed from it, so Proposed and Available don't apply. Updating the approval policy now keeps the new threshold and approvers (before, Update closed the editor and the view went back to the original rule). Plus capture hooks, and `clear()` in the autopilot runner for retyping a field.

### Roles (the reference, from v1)

| Role | What it does |
|---|---|
| Treasury Manager | Operates the treasury; can propose transactions and policy changes, subject to approval |
| Approver/Signer | Reviews, approves and signs; cannot change policies |
| Admin | Owns configuration: users and roles, thresholds, networks and tokens, policy templates |
| Compliance/Finance | Audits and exports; read access to policies, transactions and logs; cannot approve or sign |

Policy changes: MPC vaults, applied by admins; Gnosis Safe, approved by the Safe's own threshold. The app covers all four through its access levels: Admin; Approver (signers on a Safe); read-only access for Compliance/Finance; and proposing, which any member can do, for the Treasury Manager. The demo user is an Admin, so Chapter 04's change is within the rule.

## 4. Fix in `kushari-next` before recording

1. **Copy:** in `OnboardingShell.tsx:485`, "Token supports MPC Vaults…" should say **"Kushari supports…"**. Also, "Read-only monitoring" should read "Tracked wallets" so the line matches the card name.
2. **Trigger:** "Show onboarding" only appears when demo mode is off. Add a capture entry point, such as `?onboarding=1`, that clears `kb_*` sessionStorage and calls `start()`.
3. **Capture hooks:** add `data-capture` attributes to the preset pills, forge card, name input, Save, workspace input, Save & continue, the wallet cards and Finish Tour. The script then targets these, not CSS classes.
4. **Deterministic data:** fixed name, preset, pin path and workspace name, and seeded demo wallets behind the payoff shot.
5. **QA at 1440×900:** check nothing clips, fonts are loaded (`document.fonts.ready`), and the shader is warm before frame 1.

## 5. Recording: tools and pipeline

**Claude video skills checked.** None are enabled on your account. The directory offers:
- **Remotion**: programmatic video in React. Useful for a *composed* edit: chapter cards, slow push-ins on the coin flip, captions. It ships its own ffmpeg (there's none on this Mac).
- **video-shotcraft**: Remotion shot recipes for product films.
- The rest are AI generation or cleanup tools and aren't useful here. Generated footage would misrepresent the real UI.

Neither one *records* a live app. Recording is best done with the pipeline from the bookshelf showreel, rebuilt:

1. **Serve:** `next build && next start` in `kushari-next` on localhost. A production build has no dev overlay and no HMR jank.
2. **Drive:** a Playwright script, 1440×900 CSS viewport, device scale factor 2, giving a 2880×1800 master. Typing runs at a fixed cadence and pin drags follow eased paths.
3. **Slow time:** an init script scales `performance.now`, rAF and timers to 0.25×. This covers framer-motion springs, the WebGL shader and the 3.8s auto-advance. CDP screencast then catches every frame, with no dropped frames.
4. **Encode:** a Swift AVAssetWriter step resamples to a constant 60fps H.264 master. Web versions:
   - hero film: 1440p MP4, about 10 Mbps
   - tiles: MP4 plus a poster frame each
5. **QA:** grab frames at each beat boundary, check them, iterate. Clear the Playwright and browser caches afterwards.
6. **Optional:** the Remotion composition on top of the raw takes, only if you want chapter cards or push-ins.

## 6. Decisions

- **Cursor:** shown. A small synthetic pointer injected into the page, moving on eased paths with a soft press on each click. It gets captured in the same frames, so it stays frame-exact.
- **Names on camera:** "Delanoy Kunil" for identity. Workspace name: **"Acme Co."** (no stray full stop). It's short enough for the 192px input and the sidebar switcher.
- **Remotion:** yes, as the edit layer for every film. One house template gives every film the same frame, chapter card, push-ins and captions, and each chapter renders from a config. Licence: free for individuals and companies of up to 3 people.
- **Home:** the new study **replaces V2** as what the homepage card opens. `KushariCaseStudyV2` is kept and moves to `/preview/kushari-v2`, next to v1.

## 7. Order of work once approved

1. `kushari-next`: copy fix, capture entry point, `data-capture` hooks, deterministic data
2. Rebuild the capture and encode scripts in the scratchpad, then record the onboarding hero film and tiles
3. Frame QA, then deliver the files to `public/media/kushari/onboarding/`
4. Build the new page skeleton (replacing V2 on the homepage; V2 kept at /preview/kushari-v2) (hero, context, principles, chapter 01) around the footage
5. Repeat for chapters 02 to 05

## 8. Live app: "autopilot" in the page

Instead of a film, the real Kushari app runs inside the case study while a scripted agent drives it: it pans, moves the cursor, clicks and types "Acme Co.". The visitor can press **Take over** at any point and use it themselves.

**One script, two outputs.** Each touchpoint is written once as a choreography, a list of steps such as move to `[data-capture=name-input]`, type "Delanoy Kunil", click Save, then wait for the coin flip. The same script:
1. drives Playwright for recording. Remotion then turns the takes into films for mobile, social posts and fallbacks.
2. runs live in the embedded app as autopilot on desktop.

**Feasible.** The app's only server parts are `api/health` and `api/status`, and it has one dynamic route, `wallets/[id]`, which the seeded demo wallet ids can fill. So it can be built as static files and served from delanoy.fyi itself, under a path like `/kushari-app/`. That means:
- the same origin as the portfolio, so the page can talk to it
- no waiting for Render's free tier to wake up

**Looping.** A finished run holds for 4.5s, fades to its poster (the run's first frame), reloads and plays again, only while the chapter is on screen and the tab is visible. Off screen it waits. Once the visitor takes over, it never loops again. Analytics count the first start and finish only, not each loop.

**Layout.** Touchpoints is a chapter list with one preview stage beside it (each chapter's card cut in turn, progress under its row); every chapter follows below in order, and the list jumps to one. A run starts only after its frame has been in view for 0.7s, so scrolling past or jumping over a chapter doesn't start it, and a run that leaves the screen entirely resets to play from the top on return.

**Honest naming.** It's a scripted autopilot, not a live AI model. A real model running in the browser would be slow and unpredictable, and it would need an API key in a public site. Label it "Autopilot" or "Guided demo".

**Costs and risks**
- Weight: the app and its WebGL shader only load when the visitor scrolls near. Until then, the film's first frame shows as a poster.
- Motion is only as smooth as the visitor's device. On weak devices and phones, play the film instead.
- Work in `kushari-next`:
  - a static build with a base path
  - an autopilot runner with the cursor and Take over
  - a small message channel to the portfolio page (start, step and done)
