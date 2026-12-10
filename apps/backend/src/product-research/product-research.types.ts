/** Where a buyer's words were read. */
export type VoiceSource = "amazon" | "trustpilot" | "reddit" | "tiktok";

export const VOICE_SOURCES: readonly VoiceSource[] = [
  "trustpilot",
  "amazon",
  "reddit",
  "tiktok",
];

/** Whose product the words are about. */
export type VoiceSubject = "brand" | "competitor" | "category";

/** What a quote mainly expresses, as Jev reads it. */
export type VoiceKind = "pain" | "desire" | "objection" | "trigger" | "other";

/** One review or comment, in the buyer's own words. */
export interface VoiceQuote {
  readonly source: VoiceSource;
  /** Where it was said, as a strategist would cite it: "Amazon · ZIWI Peak Beef", "r/DogFood · Affordable air dried food?". */
  readonly where: string;
  readonly about: VoiceSubject;
  readonly text: string;
  /** Star rating, for reviews only. */
  readonly rating: number | null;
  readonly likes: number;
  readonly url: string;
  /** Set when Jev classified it; unclassified quotes passed only the word filter. */
  readonly kind?: VoiceKind;
}

/** What buyers say about one product and its category, read for one campaign round. */
export interface ProductResearch {
  /** The search a shopper types for this product's category, used on Amazon, Reddit and TikTok. */
  readonly query: string;
  readonly quotes: readonly VoiceQuote[];
  /** Quotes kept per source, after noise was dropped. */
  readonly read: Readonly<Record<VoiceSource, number>>;
  /** Sources that failed, so the report can say what it could not read. */
  readonly failed: readonly VoiceSource[];
}

/** A place quotes come from: a product's reviews, a thread or a video. */
export interface VoiceThread {
  readonly where: string;
  readonly url: string;
  /** Provider id used to read its quotes: an ASIN, a Reddit URL or a TikTok video id. */
  readonly ref: string;
  /** How much talk it holds, to read the busiest first. */
  readonly weight: number;
}

/** The treg calls product research makes; each returns already-normalized rows. */
export interface ProductResearchReader {
  readonly trustpilotReviews: (domain: string) => Promise<VoiceQuote[]>;
  readonly amazonProducts: (query: string) => Promise<VoiceThread[]>;
  readonly amazonReviews: (product: VoiceThread) => Promise<VoiceQuote[]>;
  readonly redditThreads: (query: string) => Promise<VoiceThread[]>;
  readonly redditComments: (thread: VoiceThread) => Promise<VoiceQuote[]>;
  readonly tiktokVideos: (query: string) => Promise<VoiceThread[]>;
  readonly tiktokComments: (video: VoiceThread) => Promise<VoiceQuote[]>;
}
