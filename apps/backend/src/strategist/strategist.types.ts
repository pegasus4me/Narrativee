import type { CampaignContext } from "../studio/campaign-context";
import type { CampaignGoal } from "../studio/campaign-goal";
import type { TimelineFeed } from "../Brand/brand-listening/research-timeline";

/** The brand's running strategy, rewritten by each review so the strategist builds on what it already knows. */
export interface StrategyMemo {
  /** Where the brand stands and what the strategist is pushing, in two or three sentences. */
  readonly summary: string;
  /** What tests and monitoring have taught so far. */
  readonly learnings: readonly string[];
  /** Signals the strategist is waiting to see grow before proposing a test. */
  readonly watching: readonly string[];
}

export type FindingSource = "instagram" | "tiktok" | "trustpilot" | "reddit" | "meta" | "google";

/** One monitoring finding a proposal rests on, as the home links to it. */
export interface ProposalEvidence {
  readonly eventId: string;
  readonly feed: TimelineFeed;
  /** Where it was seen, for its logo. */
  readonly source: FindingSource;
  readonly label: string;
  readonly url: string;
}

/** A test the strategist proposes; nothing is made until the brand starts it. */
export interface ProposalDraft {
  readonly title: string;
  readonly productId: string | null;
  readonly angle: string;
  readonly whyNow: string;
  readonly hypothesis: string;
  readonly winSignal: string;
  readonly evidence: readonly ProposalEvidence[];
}

/** What one review produced, after its output was checked against what the strategist was shown. */
export interface ReviewOutcome {
  readonly note: string;
  readonly strategy: StrategyMemo;
  readonly proposals: readonly ProposalDraft[];
}

export type ProposalStatus = "open" | "started" | "dismissed";

/** The campaign a test is started as, set up like the New Campaign form. */
export interface CampaignSetup {
  readonly name: string;
  readonly goal: CampaignGoal;
  readonly context: CampaignContext;
}

/** A stored proposal as the home shows it. */
export interface StrategistProposal extends ProposalDraft {
  readonly id: string;
  /** Set up in the conversation; null for a daily proposal, which starts as a "sales" campaign named after it. */
  readonly campaign: CampaignSetup | null;
  readonly productName: string | null;
  readonly status: ProposalStatus;
  readonly campaignId: string | null;
  readonly createdAt: string;
}

/** The latest review and the proposals waiting on the brand. */
export interface StrategistState {
  readonly review: { note: string; strategy: StrategyMemo; at: string } | null;
  readonly proposals: readonly StrategistProposal[];
}

/** Where a started test lives, and the brief its research starts from. */
export interface StartedProposal {
  readonly campaignId: string;
  readonly projectId: string;
  readonly brief: string;
}

/** Who wrote a message of the brand's conversation with its strategist. */
export type ChatRole = "brand" | "strategist";

/** One message of the conversation, with the test it proposed (whatever became of it). */
export interface StrategistMessage {
  readonly id: string;
  readonly role: ChatRole;
  readonly content: string;
  /** Short answers the team can tap to reply to the strategist's question. */
  readonly choices: readonly string[];
  readonly proposal: StrategistProposal | null;
  readonly createdAt: string;
}
