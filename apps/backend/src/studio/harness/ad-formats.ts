// Pure and import-free: the web app reads the labels, and the ad brief the layouts.

/** One proven static Meta ad format: what it looks like and which angle families it serves best. */
export interface StaticAdFormat {
  readonly id: StaticAdFormatId;
  readonly label: string;
  /** The layout a designer builds, written as an instruction. */
  readonly layout: string;
  /** Angle families it delivers best; a strategist may still pick it elsewhere with a reason. */
  readonly bestFor: readonly string[];
}

export const STATIC_AD_FORMAT_IDS = [
  "bold_headline",
  "product_hero",
  "lifestyle_scene",
  "before_after",
  "us_vs_them",
  "review_card",
  "stat_callout",
  "benefit_callouts",
  "native_post",
  "ugc_photo",
] as const;

export type StaticAdFormatId = (typeof STATIC_AD_FORMAT_IDS)[number];

export const STATIC_AD_FORMATS: readonly StaticAdFormat[] = [
  {
    id: "bold_headline",
    label: "Bold headline",
    layout:
      "the hook set in very large type fills most of the frame on a flat bold colour; the product is small or partial in a corner",
    bestFor: ["problem_agitation", "objection_busting", "seasonal_moment"],
  },
  {
    id: "product_hero",
    label: "Product hero",
    layout:
      "one striking close-up of the product or its texture, dramatic light, the hook as a short line of large text; no clutter",
    bestFor: ["product_proof", "demonstration"],
  },
  {
    id: "lifestyle_scene",
    label: "Lifestyle scene",
    layout:
      "a candid real-life moment of the buyer (or their pet or child) using the product, natural light, shot like a photo not an ad; the hook in one caption line",
    bestFor: ["routine_identity", "problem_agitation"],
  },
  {
    id: "before_after",
    label: "Before / after",
    layout:
      "the frame split in two: the problem on one side, life with the product on the other, each labelled in two or three words; the hook across the top",
    bestFor: ["problem_agitation", "demonstration"],
  },
  {
    id: "us_vs_them",
    label: "Us vs them",
    layout:
      "two columns: our product with ticks against 'the usual option' (never a named competitor) with crosses, three or four rows of short supplied facts; the hook as the title",
    bestFor: ["comparison", "objection_busting"],
  },
  {
    id: "review_card",
    label: "Review card",
    layout:
      "a real buyer's words rendered as a review card or screenshot with five stars, large and readable, over a soft photo of the product; quote only the supplied buyer words below, shortened but never reworded",
    bestFor: ["social_proof"],
  },
  {
    id: "stat_callout",
    label: "Stat callout",
    layout:
      "one big number or fact taken from the supplied product facts (price per day, ingredient count, time saved) dominates the frame, the product beside it; never an invented number",
    bestFor: ["product_proof", "objection_busting"],
  },
  {
    id: "benefit_callouts",
    label: "Benefit callouts",
    layout:
      "the product centred with three or four short benefit labels pointing at it, each two to four words from the supplied facts; the hook as the title",
    bestFor: ["product_proof", "demonstration"],
  },
  {
    id: "native_post",
    label: "Native post",
    layout:
      "looks like something from a phone, not an ad: a notes-app list, a text conversation or a social post carrying the hook in the buyer's voice, the product small at the bottom",
    bestFor: ["problem_agitation", "objection_busting", "routine_identity"],
  },
  {
    id: "ugc_photo",
    label: "UGC photo",
    layout:
      "a casual phone photo as a buyer would post it, slightly imperfect framing, the product in a real home, the hook as a native caption overlay",
    bestFor: ["social_proof", "routine_identity"],
  },
];

/** The format of this ID, or undefined for an angle from before formats were chosen. */
export function staticAdFormat(
  id: string | undefined,
): StaticAdFormat | undefined {
  return STATIC_AD_FORMATS.find((format) => format.id === id);
}

// The web reads it through a default import, the only shape its test loader resolves across apps.
export default { STATIC_AD_FORMATS, staticAdFormat };
