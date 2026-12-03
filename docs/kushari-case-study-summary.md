# Kushari case study: summary so far

*As of 2 December 2026. Media is described in words.*

## On the homepage

The Kushari card reads: *"Shared wallets, approval flows, and real-time tracking designed to bring clarity, speed, and trust to everyday crypto operations."* The tags are Crypto, Treasury and SaaS, with a note: *"Try the Product demo - done in NextJS."* The buttons are View case study, Product demo and Design system.

**On the card:** a 16-second loop through moments from the app. Each shot frames one thing, and the camera alternates between straight-on framing and a slight 3D tilt:
- a name on the identity card
- a coin turning
- a slow pan down the sidebar to the user's avatar
- "Transfer proposed"
- a pan across who has signed a proposal
- a payment being tagged Security Audit

It ends by pulling back from the Security Audit tags to the whole app.

## Opening

**Kushari.** *Case study · Crypto treasury · 2026*

> Not a wallet, not a custody provider, but the operating system for crypto finance teams.

- **Role:** sole contributor, across Discovery → Research → UI design → Prototyping → Product demo → Website.
- **Custody:** MPC Vaults and Gnosis Safe, with one policy and approval layer over both, plus watch-only tracked wallets.
- **Links:** Open the app, Design tokens.

## Context

**Problem.** Crypto treasury work is split across wallets, spreadsheets and chats. Approvals are slow and error-prone, and non-technical stakeholders can't trust what they can't audit.

**What I set out to find out.** At Koshance, the founders skipped interviews, and the product never launched. So Kushari started from one question: what would a finance team actually need to see before they trust a spend? The answer was not a better send flow but a review step, because the risk sits before the money moves, not after.

**For:**
- Crypto-active companies and DAOs that need multi-sig governance, approvals and recovery safeguards.
- Finance and ops teams that need real-time visibility of reserves, counterparties and settlement.

## Principles

| Principle | Line |
|---|---|
| Reduce friction | One workspace for actions, approvals and status. |
| Speak in workflows | Propose → Review → Approve → Execute, not raw transactions. |
| Make risk visible | Clear thresholds, policy checks and execution states. |
| Ship to learn | Working prototypes to test flows before polish. |

## Decisions

**01 How money leaves**
- **Considered:** A confirm modal on Send: check the details, click Confirm, and the money moves.
- **Chose:** Proposals as a first-class object. Sending creates a proposal that waits for the approvers the wallet's policy names, then executes.
- **Why:** The risk sits before the money moves. A modal asks one person to check their own work; a proposal puts the spend in front of the people who answer for it, against the wallet's rule.
- **Cost:** More screens, and a user who just wants to move money meets a queue.

**02 Where the work happens**
- **Considered:** A dashboard per wallet, each shaped by its custody model.
- **Chose:** One workspace across every wallet: one queue of proposals, one ledger of transactions, one view of assets, whatever holds the funds.
- **Why:** Two custody models, one operating model. Finance should be able to read a payment without first knowing whether it came from an MPC Vault or a Safe.
- **Cost:** Every wallet has to share one vocabulary.

**03 [ To write: a decision you'd now make differently ]**
- **Considered:** [ to write ]
- **Chose:** [ to write ]
- **Why:** [ to write ]
- **Cost:** [ to write ]

## Touchpoints

The four chapters are listed in the order a user meets them. A preview screen sits beside the list. It plays a short cut of each chapter in turn, and a thin line under that chapter's row fills as it plays. Pointing at a row brings that chapter onto the screen. Clicking a row, or the screen, scrolls down to the chapter.

| | Chapter | Line |
|---|---|---|
| 01 | Onboarding | Who you are, what your team is called, where the treasury lives. |
| 02 | Proposals | Proposals make the treasury's future state reviewable before it becomes irreversible. |
| 03 | Transactions | A transaction history finance can read in its own language, not a block explorer. |
| 04 | Wallets | Two custody models, one operating model, and a policy on every wallet. |

All four chapters follow below, in order. Each one has:
- a statement
- the real app playing that chapter's journey by itself, with a cursor doing the clicking and typing; the reader can take over at any time
- four beats, each with what happens and why it matters

On a computer, the journey plays live in the app. On a phone, a recording of the same journey plays in its place. The live run waits until the frame is settled on screen before it starts. It loops, and it starts over if the reader scrolls fully away.

---

### Chapter 01: Onboarding

> Onboarding asks two things, who you are and what your team is called, then shows you where the treasury will live.

**What plays:**
1. The app shrinks back slightly behind a soft blur, and "Set your identity" appears.
2. The cursor picks a colour preset, drags points on a gradient to shape it, and types a name.
3. On Save, the card turns into a coin and flips into an avatar.
4. A workspace name is typed into a field that sits exactly where the workspace switcher lives.
5. A gallery shows three ways to hold funds: MPC Vault, Gnosis Safe and Tracked Wallet.
6. On Finish Tour, the app grows back to full size, with the new avatar and workspace name in the sidebar.

**Beats:**
- **Identity.** Pick a colour, shape the gradient, type your name. The card flips into your avatar. *Signers recognise each other in the approval queue. A generated avatar means no grey circles.*
- **Workspace.** The name field sits exactly where the workspace switcher lives. *The product teaches where things are by putting them there.*
- **Wallets.** Two ways to hold a treasury, MPC Vault and Gnosis Safe, plus Tracked wallets to watch any EVM address. *Two custody models, one operating model. Everything else can still be watched.*
- **Payoff.** The app returns with your avatar and Acme Co. in the sidebar. *What you just made is already part of the product.*

---

### Chapter 02: Proposals

> Proposals make the treasury's future state reviewable before it becomes irreversible.

**What plays** (starting on the Fundraiser wallet):
1. **Send tokens** is filled in step by step: Ethereum, USDC, an address pasted in, 2,500, the note "Audit retainer, Q1." and the classification Vendor Payment.
2. "Transfer proposed" appears. In Proposals, the new transfer leads Needs approval, with 1 of 3 signed.
3. A second proposal is opened for review. It shows the wallet's threshold, who has signed and who hasn't.
4. The cursor adds the note "Matches the invoice.", approves, and enters a two-factor code. The proposal reads "3 of 3 signed. Ready to execute."
5. In Ready to execute, the proposal is executed and leaves the list.
6. A third proposal is rejected and lands in Discarded.

**Beats:**
- **Propose.** Send tokens: asset, recipient, amount, a note and a classification. Submitting signs it, and it joins Needs approval. *Money leaves as a proposal, never as a transaction.*
- **Read the policy.** The review shows the wallet's threshold, who has signed and who hasn't. *You approve against the rule, not against a hash.*
- **Sign with 2FA.** A note, then a second factor. Your signature meets the threshold. *Moving money takes two deliberate steps, never one stray click.*
- **Execute or discard.** It moves to Ready to execute and goes out in one action. A rejection lands in Discarded. *Every proposal ends somewhere you can find it.*

---

### Chapter 03: Transactions

> A transaction history finance can read in its own language, not a block explorer.

**What plays** (starting on View all):
1. The cursor reads across the columns: type and time, wallet and network, counterparty, in, out and classification.
2. A sent payment opens to show who initiated it, who approved it, who executed it, the gas and the hash.
3. Its classification is changed in place: "Secu" is typed, and Security Audit is picked.
4. A search for "Security Audit" narrows the list to eight payments, including the one just changed.
5. Export CSV is clicked.

**Beats:**
- **The ledger.** Every movement across every wallet in one list: type and time, wallet and network, counterparty, in, out, classification. *Finance reads columns, not hashes.*
- **Who and why.** Open a payment and the proposal's story is still there: who initiated, who approved, who executed, the gas and the hash. *The approval trail travels with the money.*
- **Speak finance.** Reclassify it in place, from a list your team keeps, or add a new category. *The books use the team's words, not the chain's.*
- **Find it, hand it off.** Search by those words, then export what you found as CSV. *What finance needs leaves in the format finance uses.*

---

### Chapter 04: Wallets

> Two custody models, one operating model, and a policy on every wallet: who signs, how many, and how much.

**What plays** (starting on Wallets):
1. The cursor moves across the MPC Vaults, rests on Advertising, then moves to the Gnosis Safe and the tracked wallets beneath.
2. **Advertising opens on its snapshot:**
   - Proposed: $21,167,920.74
   - Available: $11,021,708.45
   - Total: $32,189,629.19
3. **Make deposit** opens the wallet's QR code and address, then closes. The cursor rests on **Send tokens**.
4. The cursor goes through the wallet's previews:
   - proposals, filtered to Ready to execute
   - assets
   - transactions
5. **The policy:**
   - "Requires 3 of 6 approvers", with the cursor gliding along all six approvers
   - Limit per transaction: $5,000
   - network limits
   - blocked assets: OKB, Filecoin and NEAR
6. **The rule is changed in place, by an admin:**
   - The approval policy opens for editing, the threshold is raised from 3 to 4, and Update sets it to "Requires 4 of 6 approvers".
   - The limit is cleared, 10000 is typed, and Update sets it to $10,000.
7. Back on Wallets, a tracked wallet (Operations) opens. It shows only a total, its assets and its transactions.

**Beats:**
- **Two ways to operate.** MPC Vaults sign by threshold; Gnosis Safes bring an existing multisig. Both sit side by side, tracked wallets beneath. *Two custody models, one operating model.*
- **The snapshot.** A wallet opens on what is proposed, what is available and the total. Make deposit shows the address; Send tokens starts a proposal. Below, its proposals, assets and transactions. *Money already promised to a proposal is not money you can spend.*
- **The policy.** Who must sign and how many, the limit per transaction, the networks and assets allowed. An admin changes it in place: four of six approvers, $10,000 a transaction. A treasury manager can only propose a change; approvers and compliance can't make one. *The rule lives with the money it guards.*
- **Watch only.** A tracked wallet shows its total, assets and transactions: nothing proposed, no policy, no sending. *Watching is not operating.*

---

## What I'd test next

- **Riskiest assumption:** [ to write ]
- **How I'd test it:** [ to write: how, and with whom ]
- **What I suspect is wrong:** [ to write: and what I'd change if it were ]

Talk it through with me: Book a call, LinkedIn, delanoy.com. [ Email: to decide ]

The design system is a link in the opening (Design tokens). Earlier versions are kept as preview pages: v1 at `/preview/kushari-v1` and V2 at `/preview/kushari-v2`.
