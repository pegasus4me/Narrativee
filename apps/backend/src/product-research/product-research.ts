import type { VoiceClassifier } from "./product-research.classify";
import {
  VOICE_SOURCES,
  type ProductResearch,
  type ProductResearchReader,
  type VoiceQuote,
  type VoiceSource,
  type VoiceSubject,
  type VoiceThread,
} from "./product-research.types";

/** The busiest products, threads and videos read per source; more repeats what these already say. */
const THREADS_PER_SOURCE = 3;
const COMPETITOR_COMPANIES = 2;
// Below this a comment is a tag, an emoji or "so cute": nothing a strategist can use.
const MIN_WORDS = 4;
const MIN_LETTERS = 20;
// A low rating is where the pains and objections are; half the sample keeps them in view.
const LOW_RATING = 3;
// Below this Jev reads a quote as noise: thanks, review requests, bare facts. Real doubts scored 0.44 and up.
const MIN_USEFUL = 0.35;
const CLASSIFY_CONCURRENCY = 16;

/** What one campaign round's research needs to know about the product and its rivals. */
export interface ProductResearchInput {
  readonly query: string;
  readonly brandName: string;
  /** The brand's site as Trustpilot files it, or null when unknown. */
  readonly brandDomain: string | null;
  readonly competitorDomains: readonly string[];
}

const normalize = (text: string): string =>
  text.toLowerCase().replace(/\s+/g, " ").trim();

/** Whether a comment says something: enough words and letters, not an emoji or a tag. */
export function isSpeech(text: string): boolean {
  const words = text.split(/\s+/).filter((word) => /\p{L}/u.test(word));
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  return (
    words.length >= MIN_WORDS &&
    letters >= MIN_LETTERS &&
    !/^(@\S+\s*)+$/.test(text)
  );
}

const about = (subject: VoiceSubject) => (quotes: VoiceQuote[]) =>
  quotes.map((quote) => ({ ...quote, about: subject }));

const busiest = (threads: VoiceThread[]): VoiceThread[] =>
  [...threads].sort((a, b) => b.weight - a.weight).slice(0, THREADS_PER_SOURCE);

/** Reads each thread; one that fails is skipped, not the source. */
async function readThreads(
  threads: VoiceThread[],
  read: (thread: VoiceThread) => Promise<VoiceQuote[]>,
  subjectOf: (thread: VoiceThread) => VoiceSubject,
): Promise<VoiceQuote[]> {
  const results = await Promise.allSettled(
    threads.map(async (thread) => about(subjectOf(thread))(await read(thread))),
  );
  if (threads.length && results.every(({ status }) => status === "rejected"))
    throw new Error("Every thread failed.");
  return results.flatMap((result) =>
    result.status === "fulfilled" ? result.value : [],
  );
}

/**
 * Reads what buyers say about the product's category, the brand and its rivals:
 * Trustpilot reviews, Amazon reviews of the best-selling rival products, and the busiest
 * Reddit threads and TikTok videos for the category search. A source that fails is listed, not thrown.
 * With a classifier, Jev drops the noise and tags each quote as a pain, desire, objection or trigger.
 */
export async function researchProduct(
  reader: ProductResearchReader,
  input: ProductResearchInput,
  classify?: VoiceClassifier | null,
): Promise<ProductResearch> {
  const brand = normalize(input.brandName);
  const mentionsBrand = (thread: VoiceThread): VoiceSubject =>
    normalize(thread.where).includes(brand) ? "brand" : "competitor";
  const companies = [
    ...(input.brandDomain
      ? [{ domain: input.brandDomain, subject: "brand" as const }]
      : []),
    ...input.competitorDomains
      .slice(0, COMPETITOR_COMPANIES)
      .map((domain) => ({ domain, subject: "competitor" as const })),
  ];
  const sources: Record<VoiceSource, () => Promise<VoiceQuote[]>> = {
    trustpilot: async () => {
      const results = await Promise.allSettled(
        companies.map(async ({ domain, subject }) =>
          about(subject)(await reader.trustpilotReviews(domain)),
        ),
      );
      if (
        companies.length &&
        results.every(({ status }) => status === "rejected")
      )
        throw new Error("Trustpilot failed.");
      return results.flatMap((result) =>
        result.status === "fulfilled" ? result.value : [],
      );
    },
    amazon: async () =>
      readThreads(
        busiest(await reader.amazonProducts(input.query)),
        reader.amazonReviews,
        mentionsBrand,
      ),
    reddit: async () =>
      readThreads(
        busiest(await reader.redditThreads(input.query)),
        reader.redditComments,
        () => "category",
      ),
    tiktok: async () =>
      readThreads(
        busiest(
          (await reader.tiktokVideos(input.query)).filter(
            ({ weight }) => weight > 0,
          ),
        ),
        reader.tiktokComments,
        () => "category",
      ),
  };
  const settled = await Promise.allSettled(
    VOICE_SOURCES.map((source) => sources[source]()),
  );
  const seen = new Set<string>();
  const quotes: VoiceQuote[] = [];
  const read = { trustpilot: 0, amazon: 0, reddit: 0, tiktok: 0 };
  const failed: VoiceSource[] = [];
  settled.forEach((result, index) => {
    const source = VOICE_SOURCES[index];
    if (result.status === "rejected") {
      failed.push(source);
      return;
    }
    for (const quote of result.value) {
      const key = normalize(quote.text);
      if (!isSpeech(quote.text) || seen.has(key)) continue;
      seen.add(key);
      quotes.push(quote);
    }
  });
  const kept = classify ? await classified(quotes, classify) : quotes;
  for (const quote of kept) read[quote.source] += 1;
  return { query: input.query, quotes: kept, read, failed };
}

/** Drops what Jev reads as noise and tags the rest; a quote Jev could not read is kept untagged. */
async function classified(
  quotes: VoiceQuote[],
  classify: VoiceClassifier,
): Promise<VoiceQuote[]> {
  const results: (VoiceQuote | null)[] = new Array(quotes.length);
  let next = 0;
  const worker = async () => {
    while (next < quotes.length) {
      const index = next++;
      const quote = quotes[index];
      try {
        const reading = await classify(quote.text);
        results[index] =
          reading.useful >= MIN_USEFUL
            ? { ...quote, kind: reading.kind }
            : null;
      } catch {
        results[index] = quote;
      }
    }
  };
  await Promise.all(Array.from({ length: CLASSIFY_CONCURRENCY }, worker));
  return results.filter((quote): quote is VoiceQuote => quote !== null);
}

/** The research when nothing could be read: every source failed. */
export function failedProductResearch(): ProductResearch {
  return {
    query: "",
    quotes: [],
    read: { trustpilot: 0, amazon: 0, reddit: 0, tiktok: 0 },
    failed: [...VOICE_SOURCES],
  };
}

const weight = (quote: VoiceQuote): number =>
  quote.likes * 100 + quote.text.length;

const isComplaint = ({ rating, kind }: VoiceQuote): boolean =>
  kind === "pain" ||
  kind === "objection" ||
  (rating !== null && rating <= LOW_RATING);

/**
 * The quotes the lead reads: per source, the most liked and fullest, with pains, objections
 * and low ratings taking half the room so complaints are not buried under five-star praise.
 */
export function voiceSample(
  research: ProductResearch,
  perSource: number,
): VoiceQuote[] {
  return VOICE_SOURCES.flatMap((source) => {
    const ranked = research.quotes
      .filter((quote) => quote.source === source)
      .sort((a, b) => weight(b) - weight(a));
    const low = ranked.filter(isComplaint);
    const picked = new Set(low.slice(0, Math.floor(perSource / 2)));
    for (const quote of ranked) {
      if (picked.size >= perSource) break;
      picked.add(quote);
    }
    return [...picked];
  });
}
