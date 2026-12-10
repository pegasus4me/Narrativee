// Pure, importing only pure modules: the web app reuses it for ads made by hand from the Studio.
import { staticAdFormat } from "./ad-formats";

/** The angle fields a creation brief is written from. */
export interface BriefAngle {
  readonly id: string;
  readonly title: string;
  readonly hook: string;
  /** Scored alternatives; the best one not used becomes the second variation. */
  readonly hookOptions?: readonly {
    readonly text: string;
    readonly score: number;
  }[];
  readonly message: string;
  readonly audience: string;
  readonly problem: string;
  readonly visualDirection: string;
  readonly rationale: string;
  /** The static format the strategist chose; absent on angles from before formats were chosen. */
  readonly format?: string;
  /** Buyer words and searches the angle rests on; a review card quotes the first buyer words. */
  readonly signals?: readonly {
    readonly kind: string;
    readonly detail: string;
  }[];
}

/** A selected competitor ad, as far as picking references needs it. */
export interface BriefCompetitorAd {
  readonly id: string;
  readonly advertiser: string;
  readonly text: string;
  readonly format: string | null;
  readonly media: readonly string[];
}

/** One ad's place in the research ranking. */
export interface BriefRankedAd {
  readonly adId: string;
  readonly rank: number;
  readonly daysRunning: number | null;
  readonly variantCount: number;
  readonly signal:
    | { readonly basis: "eu_reach"; readonly euReach: number }
    | { readonly basis: "delivery" };
}

/** A reference ad, summarised for the creation brief. */
export interface CompetitorHighlight {
  readonly advertiser: string;
  readonly signal: string;
  readonly text: string;
}

/** A ranked research ad whose image can be attached as a style reference. */
export interface ReferenceAd extends CompetitorHighlight {
  readonly adId: string;
  readonly imageUrl: string;
}

// campaignGenerationSchema accepts at most five references per request.
export const MAX_GENERATION_REFERENCES = 5;
// Enough of the ad copy for the designer to recognise its hook.
const COMPETITOR_TEXT_CHARS = 140;
const ADVERTISER_CHARS = 80;
// The Studio creator route accepts messages up to this length.
const MAX_BRIEF_CHARS = 4000;
// Per-field budgets keep the whole brief under MAX_BRIEF_CHARS with three competitors.
const FIELD_CHARS = {
  title: 150,
  hook: 200,
  message: 400,
  audience: 300,
  problem: 300,
  visualDirection: 900,
  rationale: 500,
} as const;

// Angles from before formats were chosen still get a concrete composition, or the team repeats one layout (pack beside a bowl).
const COMPOSITIONS = [
  "macro close-up of the product or its texture, no packaging in view, large graphic text",
  "real-life scene with a person or an animal in action, candid shot, natural light",
  "typographic layout: the hook dominates the image, the product is small or partial, flat bold colours",
  "top-down flat lay on an unexpected surface, everyday objects around the product",
  "before / after or a two-part comparison on a contrasting background",
  "testimonial or native social media screenshot style, raw vertical framing, barely retouched",
] as const;

/** A stable number per angle, so each angle starts from a different composition and reference. */
export function angleVariationOffset(angleId: string): number {
  return [...angleId].reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

function clip(text: string, limit: number): string {
  const compact = text.replace(/\s+/g, " ").trim();
  return compact.length > limit ? `${compact.slice(0, limit - 1)}…` : compact;
}

function describeSignal(ad: BriefRankedAd): string {
  const parts = [
    ad.signal.basis === "eu_reach"
      ? `EU reach ${ad.signal.euReach.toLocaleString("en-US")}`
      : null,
    ad.daysRunning !== null ? `running ${ad.daysRunning} days` : null,
    `${ad.variantCount} variant(s)`,
  ];
  return parts.filter(Boolean).join(", ");
}

/** The ad's image, or null when it only has a video. */
export function referenceImageUrl(
  ad: Pick<BriefCompetitorAd, "format" | "media">,
): string | null {
  // Video ads list their preview image first, then the video itself.
  if (ad.format === "VIDEO" && ad.media.length < 2) return null;
  return ad.media[0] ?? null;
}

/** Research ads with an image, in ranking order; unranked ads follow. */
export function referenceAdCandidates<
  TAd extends BriefCompetitorAd,
  TRanked extends BriefRankedAd,
>(run: {
  readonly adRanking?: { readonly ads: readonly TRanked[] } | null;
  readonly competitorAds?: readonly TAd[];
}): ReferenceAd[] {
  const ranking = new Map(
    (run.adRanking?.ads ?? []).map((entry) => [entry.adId, entry]),
  );
  const position = (id: string) =>
    ranking.get(id)?.rank ?? Number.POSITIVE_INFINITY;
  return [...(run.competitorAds ?? [])]
    .sort((a, b) => position(a.id) - position(b.id))
    .flatMap((ad) => {
      const imageUrl = referenceImageUrl(ad);
      const entry = ranking.get(ad.id);
      return imageUrl
        ? [
            {
              adId: ad.id,
              imageUrl,
              advertiser: ad.advertiser,
              signal: entry ? describeSignal(entry) : "",
              text: clip(ad.text, COMPETITOR_TEXT_CHARS),
            },
          ]
        : [];
    });
}

/** The candidates starting at this angle's own offset, so angles follow different ads. */
export function candidatesForAngle(
  angleId: string,
  candidates: readonly ReferenceAd[],
): ReferenceAd[] {
  const start = angleVariationOffset(angleId) % (candidates.length || 1);
  return [...candidates.slice(start), ...candidates.slice(0, start)];
}

const QUOTE_CHARS = 220;

/** The layout to build: the format the strategist chose, with the buyer words a review card quotes, else a rotating composition. */
function formatLines(angle: BriefAngle): string[] {
  const format = staticAdFormat(angle.format);
  if (!format)
    return [
      `Required composition: ${COMPOSITIONS[angleVariationOffset(angle.id) % COMPOSITIONS.length]}.`,
    ];
  const quote = angle.signals?.find(({ kind }) => kind !== "trend")?.detail;
  return [
    `Ad format: ${format.label}. Layout: ${format.layout}.`,
    ...(format.id === "review_card" && quote
      ? [`Buyer words to quote: "${clip(quote, QUOTE_CHARS)}"`]
      : []),
  ];
}

/** Turns an approved research angle into the creation brief the Studio team executes. */
export function buildAngleCreativeBrief(
  angle: BriefAngle,
  references: readonly CompetitorHighlight[] = [],
): string {
  const field = (key: keyof typeof FIELD_CHARS) =>
    clip(angle[key], FIELD_CHARS[key]);
  return [
    `Create a static Meta ad for the approved angle "${field("title")}".`,
    `Hook to show on the image: ${field("hook")}`,
    `Message: ${field("message")}`,
    `Audience: ${field("audience")}`,
    `Customer problem: ${field("problem")}`,
    `Visual direction: ${field("visualDirection")}`,
    `Why this angle: ${field("rationale")}`,
    ...formatLines(angle),
    "It must look clearly different (framing, setting, colours, text placement) from the creatives already made for the project's other angles: do not reuse their layout. Apply the same idea to every requested size. Keep the hook readable. Never invent an offer, a number or a testimonial.",
    ...(references.length
      ? [
          "Reference ads attached as style images: follow their composition, framing, hierarchy, lighting and mood, applied to our product and this angle. Never copy their brand, logo, monogram, signature pattern, product, claims or text. In the concept, name the advertiser of the reference you followed.",
          ...references.map(
            ({ advertiser, signal, text }, index) =>
              `${index + 1}. ${clip(advertiser, ADVERTISER_CHARS)}${signal ? ` (${clip(signal, ADVERTISER_CHARS)})` : ""}${text ? `: "${clip(text, COMPETITOR_TEXT_CHARS)}"` : ""}`,
          ),
        ]
      : []),
  ]
    .join("\n")
    .slice(0, MAX_BRIEF_CHARS);
}

// The backend compiles to CommonJS; the web app reads these through the default export.
export default {
  MAX_GENERATION_REFERENCES,
  angleVariationOffset,
  buildAngleCreativeBrief,
  candidatesForAngle,
  referenceAdCandidates,
  referenceImageUrl,
};
