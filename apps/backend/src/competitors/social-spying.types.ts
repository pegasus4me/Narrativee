/** A public TikTok post as the social-spying task stores it. */
export interface SocialPost {
  readonly postId: string;
  readonly url: string;
  readonly author: string;
  readonly caption: string;
  readonly postedAt: string | null;
  readonly durationSeconds: number | null;
  /** TikTok marks paid placements; organic and paid virality read differently. */
  readonly isAd: boolean;
  readonly views: number;
  readonly likes: number;
  readonly comments: number;
  readonly shares: number;
}

/** One line of a post's spoken transcript. */
export interface TranscriptLine {
  readonly startSeconds: number;
  readonly text: string;
}

/** A viewer comment, with the likes that show how many people agree with it. */
export interface SocialComment {
  readonly text: string;
  readonly likes: number;
}

/** What the agent learned from one post: how it holds attention and what its viewers say. */
export interface SocialInsight {
  /** The opening line or visual promise of the first seconds, quoted where spoken. */
  readonly hook: string;
  readonly hookType: string;
  readonly tension: string;
  readonly payoff: string;
  /** Doubts and objections raised in the comments. */
  readonly objections: readonly string[];
  /** Comment phrases quoted verbatim, the words buyers use themselves. */
  readonly buyerLanguage: readonly string[];
  /** What makes viewers want it, as the comments show. */
  readonly desires: readonly string[];
  /** False when the post had no transcript, so the hook was read from the caption only. */
  readonly hasTranscript: boolean;
}

/** Where a post was found: on a saved competitor's account or by searching the brand's category. */
export type SocialSource =
  | { readonly kind: "competitor"; readonly competitorId: string }
  | { readonly kind: "category" };

/** Reads public TikTok data; each method is one paid provider call. */
export interface SocialReader {
  readonly profileVideos: (handle: string) => Promise<SocialPost[]>;
  readonly searchVideos: (query: string) => Promise<SocialPost[]>;
  readonly transcript: (url: string) => Promise<TranscriptLine[]>;
  readonly comments: (url: string) => Promise<SocialComment[]>;
}
