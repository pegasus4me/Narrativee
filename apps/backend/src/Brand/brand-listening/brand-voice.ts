import type {
  MentionAnalysis,
  MentionKind,
  MentionSentiment,
  MentionSource,
} from "./brand-listening.types";

/** Themes a summary keeps; the long tail rarely changes an angle. */
export const MAX_THEMES = 8;
const QUOTES_PER_THEME = 3;
// Short quotes keep the summary small enough for the creative specialist's input.
const MAX_QUOTE_CHARS = 280;

/** A stored mention the model has read. */
export interface AnalyzedMention {
  readonly source: MentionSource;
  readonly url: string;
  readonly text: string;
  readonly likes: number;
  readonly analysis: MentionAnalysis;
}

/** One recurring thing people say, with the words they used. */
export interface BrandVoiceTheme {
  readonly kind: MentionKind;
  readonly topic: string;
  readonly count: number;
  readonly quotes: readonly {
    readonly text: string;
    readonly url: string;
    readonly source: MentionSource;
  }[];
}

/** What people say about the brand, summed up from its relevant mentions. */
export interface BrandVoice {
  readonly mentions: number;
  readonly sentiment: Readonly<Record<MentionSentiment, number>>;
  readonly themes: readonly BrandVoiceTheme[];
}

/** Groups relevant mentions by kind and topic, biggest theme first, quoting the most-liked words in each. */
export function summarizeBrandVoice(
  mentions: readonly AnalyzedMention[],
): BrandVoice {
  const relevant = mentions.filter(({ analysis }) => analysis.relevant);
  const sentiment: Record<MentionSentiment, number> = {
    positive: 0,
    negative: 0,
    neutral: 0,
    mixed: 0,
  };
  const groups = new Map<string, AnalyzedMention[]>();
  for (const mention of relevant) {
    sentiment[mention.analysis.sentiment]++;
    const key = `${mention.analysis.kind}\u0000${mention.analysis.topic}`;
    groups.set(key, [...(groups.get(key) ?? []), mention]);
  }
  const themes = [...groups.values()]
    .map((group) => ({
      kind: group[0]!.analysis.kind,
      topic: group[0]!.analysis.topic,
      count: group.length,
      quotes: [...group]
        .sort((a, b) => b.likes - a.likes)
        .slice(0, QUOTES_PER_THEME)
        .map(({ text, url, source }) => ({
          text: text.slice(0, MAX_QUOTE_CHARS),
          url,
          source,
        })),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_THEMES);
  return { mentions: relevant.length, sentiment, themes };
}
