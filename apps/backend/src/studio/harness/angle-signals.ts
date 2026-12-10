import { z } from "zod";
import type { BrandVoice } from "../../Brand/brand-listening/brand-voice";
import type { MarketTrendBrief } from "../../market-trends/market-trends.store";
import type { ProductResearch } from "../../product-research";

/** Signals an angle may name; more would bury the one that matters. */
export const MAX_ANGLE_SIGNALS = 4;

/**
 * What an angle rests on beyond competitor ads: a theme the brand's customers raise, a review or
 * comment read for this product (a "voice"), quoted in their words, or a search rising in its
 * category. Copied from the run's context, then checked.
 */
export const angleSignalSchema = z
  .object({
    kind: z.enum(["customer", "voice", "trend"]),
    /** The customer theme's topic, the voice's `where`, or the rising search, exactly as given. */
    label: z.string().min(1).max(200),
    /** One of that theme's quotes verbatim, or the search's growth ("+150%" or "Breakout"). */
    detail: z.string().min(1).max(600),
    /** The quote's link; null for a search. */
    url: z.string().max(2048).nullable(),
  })
  .strict();

export type AngleSignal = z.infer<typeof angleSignalSchema>;

interface GroundingData {
  readonly brandVoice?: BrandVoice;
  readonly marketTrends?: readonly MarketTrendBrief[];
  readonly productResearch?: ProductResearch;
}

const normalize = (text: string): string =>
  text.trim().replace(/\s+/g, " ").toLowerCase();

/** The signal as the brand's data states it, or null when the model invented or misquoted it. */
function knownSignal(
  signal: AngleSignal,
  data: GroundingData,
): AngleSignal | null {
  const label = normalize(signal.label);
  if (signal.kind === "trend") {
    const trend = data.marketTrends?.find(
      ({ search }) => normalize(search) === label,
    );
    return trend
      ? { kind: "trend", label: trend.search, detail: trend.growth, url: null }
      : null;
  }
  const detail = normalize(signal.detail);
  if (signal.kind === "voice") {
    // The model may shorten a long quote; the stored words and link are what the card shows.
    const voice = data.productResearch?.quotes.find(
      (quote) =>
        normalize(quote.where) === label &&
        normalize(quote.text).includes(detail),
    );
    return voice
      ? {
          kind: "voice",
          label: voice.where,
          detail: voice.text,
          url: voice.url,
        }
      : null;
  }
  for (const theme of data.brandVoice?.themes ?? []) {
    if (normalize(theme.topic) !== label) continue;
    // The model may shorten a long quote; the stored words and link are what the card shows.
    const quote = theme.quotes.find(({ text }) =>
      normalize(text).includes(detail),
    );
    if (quote)
      return {
        kind: "customer",
        label: theme.topic,
        detail: quote.text,
        url: quote.url,
      };
  }
  return null;
}

/** Keeps only the signals the brand's data backs, in their stored words, without repeats. */
export function knownSignals(
  signals: readonly AngleSignal[],
  data: GroundingData,
): AngleSignal[] {
  const kept = new Map<string, AngleSignal>();
  for (const signal of signals) {
    const known = knownSignal(signal, data);
    if (known) kept.set(`${known.kind}:${known.label}:${known.detail}`, known);
  }
  return [...kept.values()].slice(0, MAX_ANGLE_SIGNALS);
}

/** Whether the run has customer themes, buyer voices or rising searches an angle could rest on. */
export function hasGroundingData(data: GroundingData): boolean {
  return Boolean(
    data.brandVoice?.themes.length ||
      data.productResearch?.quotes.length ||
      data.marketTrends?.length,
  );
}

/** Drops unbacked signals from a draft's angles before it is validated, like unknown source URLs. */
export function withKnownSignals(draft: unknown, data: GroundingData): unknown {
  const record = draft as { angles?: unknown };
  if (!Array.isArray(record?.angles)) return draft;
  return {
    ...record,
    angles: record.angles.map((angle: { signals?: unknown }) => {
      const parsed = z.array(angleSignalSchema).safeParse(angle?.signals);
      return parsed.success
        ? { ...angle, signals: knownSignals(parsed.data, data) }
        : angle;
    }),
  };
}
