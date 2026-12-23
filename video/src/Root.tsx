import { Composition } from "remotion";
import { KushariOnboarding, kushariOnboardingDuration } from "./films/KushariOnboarding";
import { KushariOnboardingCard, kushariOnboardingCardDuration } from "./films/KushariOnboardingCard";
import { KushariProposals, kushariProposalsDuration } from "./films/KushariProposals";
import { KushariProposalsCard, kushariProposalsCardDuration } from "./films/KushariProposalsCard";
import { KushariTransactions, kushariTransactionsDuration } from "./films/KushariTransactions";
import { KushariTransactionsCard, kushariTransactionsCardDuration } from "./films/KushariTransactionsCard";
import { KushariWallets, kushariWalletsDuration } from "./films/KushariWallets";
import { KushariWalletsCard, kushariWalletsCardDuration } from "./films/KushariWalletsCard";
import { KushariCover, kushariCoverDuration } from "./films/KushariCover";
import { KushariSocial, kushariSocialDuration, SOCIAL_W, SOCIAL_H } from "./films/KushariSocial";
import { TokensCover, tokensCoverDuration } from "./films/TokensCover";
import { TokensLaunch, tokensLaunchDuration, TOKENS_W, TOKENS_H } from "./films/TokensLaunch";

export function Root() {
  return (
    <>
      {/* Web: what the case study plays on phones and before the live demo loads. */}
      <Composition
        id="KushariOnboarding"
        component={KushariOnboarding}
        durationInFrames={kushariOnboardingDuration}
        fps={60}
        width={1920}
        height={1200}
      />
      {/* Master: full capture resolution, for social cuts and re-edits. */}
      <Composition
        id="KushariOnboardingMaster"
        component={KushariOnboarding}
        durationInFrames={kushariOnboardingDuration}
        fps={60}
        width={2880}
        height={1800}
      />
      {/* Card preview: isometric macro loop for the touchpoint card. */}
      <Composition
        id="KushariOnboardingCard"
        component={KushariOnboardingCard}
        durationInFrames={kushariOnboardingCardDuration}
        fps={60}
        width={960}
        height={600}
      />
      {/* Chapter 02 — Proposals: web film, master, card preview. */}
      <Composition
        id="KushariProposals"
        component={KushariProposals}
        durationInFrames={kushariProposalsDuration}
        fps={60}
        width={1920}
        height={1200}
      />
      <Composition
        id="KushariProposalsMaster"
        component={KushariProposals}
        durationInFrames={kushariProposalsDuration}
        fps={60}
        width={2880}
        height={1800}
      />
      <Composition
        id="KushariProposalsCard"
        component={KushariProposalsCard}
        durationInFrames={kushariProposalsCardDuration}
        fps={60}
        width={960}
        height={600}
      />
      {/* Chapter 04 — Transactions: web film, master, card preview. */}
      <Composition
        id="KushariTransactions"
        component={KushariTransactions}
        durationInFrames={kushariTransactionsDuration}
        fps={60}
        width={1920}
        height={1200}
      />
      <Composition
        id="KushariTransactionsMaster"
        component={KushariTransactions}
        durationInFrames={kushariTransactionsDuration}
        fps={60}
        width={2880}
        height={1800}
      />
      <Composition
        id="KushariTransactionsCard"
        component={KushariTransactionsCard}
        durationInFrames={kushariTransactionsCardDuration}
        fps={60}
        width={960}
        height={600}
      />
      {/* Chapter 04 — Wallets: web film, master, card preview. */}
      <Composition
        id="KushariWallets"
        component={KushariWallets}
        durationInFrames={kushariWalletsDuration}
        fps={60}
        width={1920}
        height={1200}
      />
      <Composition
        id="KushariWalletsMaster"
        component={KushariWallets}
        durationInFrames={kushariWalletsDuration}
        fps={60}
        width={2880}
        height={1800}
      />
      <Composition
        id="KushariWalletsCard"
        component={KushariWalletsCard}
        durationInFrames={kushariWalletsCardDuration}
        fps={60}
        width={960}
        height={600}
      />
      {/* Social: the case study itself, 4:5, for LinkedIn and X. */}
      <Composition
        id="KushariSocial"
        component={KushariSocial}
        durationInFrames={kushariSocialDuration}
        fps={60}
        width={SOCIAL_W}
        height={SOCIAL_H}
      />
      {/* Tokens: the design system's launch film, 16:9. */}
      <Composition
        id="TokensLaunch"
        component={TokensLaunch}
        durationInFrames={tokensLaunchDuration}
        fps={60}
        width={TOKENS_W}
        height={TOKENS_H}
      />
      {/* Tokens cover: the homepage card's loop, small and silent. */}
      <Composition
        id="TokensCover"
        component={TokensCover}
        durationInFrames={tokensCoverDuration}
        fps={60}
        width={1440}
        height={900}
      />

      {/* Cover: the homepage card for the case study. */}
      <Composition
        id="KushariCover"
        component={KushariCover}
        durationInFrames={kushariCoverDuration}
        fps={60}
        width={1600}
        height={1000}
      />
    </>
  );
}
