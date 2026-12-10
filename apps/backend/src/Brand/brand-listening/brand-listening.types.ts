/** Where a mention was read. */
export type MentionSource = "instagram" | "tiktok" | "trustpilot" | "reddit";

/** The brand's own social accounts, without the leading @. */
export interface SocialHandles {
  readonly instagram?: string;
  readonly tiktok?: string;
}

/** One thing said about the brand, as a reader returns it before it is stored. */
export interface RawMention {
  readonly source: MentionSource;
  /** Stable per source, so a second read of the same comment or review is skipped. */
  readonly externalId: string;
  readonly url: string;
  readonly text: string;
  /** Star rating, for reviews only. */
  readonly rating: number | null;
  readonly likes: number;
  /** The post a comment answers, or a Reddit thread's subreddit and title. */
  readonly context: string | null;
  readonly publishedAt: string | null;
}

export type MentionSentiment = "positive" | "negative" | "neutral" | "mixed";
export type MentionKind =
  | "praise"
  | "complaint"
  | "question"
  | "objection"
  | "desire"
  | "other";

/** What the model read in one mention. */
export interface MentionAnalysis {
  /** False for spam, giveaways, tags of friends, or Reddit posts about something else with the same name. */
  readonly relevant: boolean;
  readonly sentiment: MentionSentiment;
  readonly kind: MentionKind;
  /** 1-4 words naming what it is about, such as "sizing" or "delivery time". */
  readonly topic: string;
}

/** Reads public posts, comments and reviews; each method is one paid provider call. */
export interface ListeningReader {
  readonly instagramPosts: (handle: string) => Promise<ListenedPost[]>;
  readonly instagramComments: (post: ListenedPost) => Promise<RawMention[]>;
  readonly tiktokPosts: (handle: string) => Promise<ListenedPost[]>;
  readonly tiktokComments: (post: ListenedPost) => Promise<RawMention[]>;
  readonly trustpilotReviews: (domain: string) => Promise<RawMention[]>;
  readonly redditPosts: (query: string) => Promise<RawMention[]>;
}

/** One of the brand's own posts, whose comments are worth reading. */
export interface ListenedPost {
  readonly url: string;
  readonly caption: string;
  readonly comments: number;
  readonly publishedAt: string | null;
}

/** What one listening pass over a brand did. */
export interface ListeningResult {
  readonly read: number;
  readonly added: number;
  readonly analyzed: number;
  readonly failed: number;
}
