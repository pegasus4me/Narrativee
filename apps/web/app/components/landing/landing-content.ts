import type { Icon } from "./stickers/fun";
import {
  analyze,
  brandBrain,
  create,
  ideation,
  research,
} from "./stickers/icons";

/** A real Narrativee output to show in a media slot. */
export interface LandingMedia {
  readonly type: "image" | "video";
  /** Path under `public/`, for example `/landing/ad-1.jpg`. */
  readonly src: string;
  readonly alt: string;
  /** `contain` shows the whole image (a tall panel); `cover`, the default, fills the frame. */
  readonly fit?: "cover" | "contain";
}

/** A spot on the landing that shows a placeholder until `media` is set. */
export interface MediaSlotContent {
  /** What belongs here, shown on the placeholder. */
  readonly label: string;
  readonly media?: LandingMedia;
}

/** An ad in the hero wall; `aspect` matches the Meta format it was made for. */
export interface WallAd extends MediaSlotContent {
  readonly aspect: "1:1" | "4:5" | "9:16";
}

/** One stage of the workflow in "How it works". */
export interface WorkflowStep {
  /** Animated sticker shown next to the title. */
  readonly sticker: Icon;
  readonly title: string;
  readonly copy: string;
  readonly visual: StepVisual;
}

/** What a step shows beside its text: a Narrativee screenshot, or a looping feed of the agents researching. */
export type StepVisual =
  | { readonly kind: "screenshot"; readonly slot: MediaSlotContent }
  | { readonly kind: "brand-learning" }
  | { readonly kind: "research-activity" }
  | { readonly kind: "angle-proposals" }
  | { readonly kind: "ad-formats" }
  | { readonly kind: "ad-performance" };

/** One thing the Brand Brain learns from a website, shown as a card in step 1. */
export type BrandFinding =
  | {
      readonly kind: "palette";
      readonly label: string;
      readonly colors: readonly string[];
    }
  | { readonly kind: "text"; readonly label: string; readonly value: string };

/** An angle the agents propose, tied to the competitor ads it came from. */
export interface AngleProposal {
  readonly title: string;
  readonly source: string;
}

/** An ad shown in step 4, in the Meta format it was made for. */
export interface FormatAd {
  readonly aspect: WallAd["aspect"];
  readonly src: string;
}

/** An ad row in step 5's dashboard demo; the numbers are illustrative. */
export interface PerformanceRow {
  readonly title: string;
  readonly src: string;
  readonly spend: string;
  readonly roas: string;
  readonly isWinner?: boolean;
}

/** One line of the research feed, said by Atlas (the strategist) or Milo (the creative specialist). */
export interface ActivityLine {
  readonly agent: "atlas" | "milo";
  readonly text: string;
  /** Shown dimmed, for a line that corrects an earlier step. */
  readonly muted?: boolean;
}

const sundaysAd = (
  aspect: WallAd["aspect"],
  src: string,
  alt: string,
): WallAd => ({
  aspect,
  label: "Ad made with Narrativee",
  media: { type: "image", src, alt },
});

// Add real pet ads made with Narrativee here, in a mix of formats; the wall stays hidden while this is empty.
const WALL_SOURCE: readonly WallAd[] = [
  sundaysAd(
    "4:5",
    "/landing/ad-sundays-beef-inspector.webp",
    "Sundays for Dogs ad: a small dog in safety goggles inspects a bag of food through a magnifying glass, 40% off",
  ),
  sundaysAd(
    "9:16",
    "/landing/ad-sundays-bow-story.webp",
    "Sundays for Dogs story ad: Black Friday called, the bow was non-negotiable, a small dog in a big orange bow, 40% off",
  ),
  sundaysAd(
    "4:5",
    "/landing/ad-sundays-kitchen-reset.webp",
    "Sundays for Dogs ad: dinner shouldn't need a kitchen reset, a hand pours air-dried food for a waiting dog",
  ),
  sundaysAd(
    "1:1",
    "/landing/ad-sundays-nibble-dinner.webp",
    "Sundays for Dogs square ad: not a nibble, dinner, a bowl of small bites, Black Friday 40% off",
  ),
  sundaysAd(
    "4:5",
    "/landing/ad-sundays-tiny-dog.webp",
    "Sundays for Dogs ad: tiny dog, full-speed living room, a small dog running past small bites, 40% off",
  ),
  sundaysAd(
    "4:5",
    "/landing/ad-sundays-measurement.webp",
    "Sundays for Dogs ad: a very official small-bite measurement, a dog in a hard hat beside a tape measure of small bites, 40% off",
  ),
  sundaysAd(
    "4:5",
    "/landing/ad-sundays-black-friday.webp",
    "Sundays for Dogs ad: a Black Friday deal for the bowls that come around every day",
  ),
  sundaysAd(
    "4:5",
    "/landing/ad-sundays-small-bites.webp",
    "Sundays for Dogs ad: small bites for small dogs, 40% off, a bag, a bowl and a small dog eating",
  ),
  sundaysAd(
    "4:5",
    "/landing/ad-sundays-91-beef.webp",
    "Sundays for Dogs ad: 91% beef, small rounded pieces for dogs under 20 lb",
  ),
];

// The marquee needs each copy wider than the screen, so a short list repeats until it has this many slots.
const MIN_WALL_SLOTS = 14;

export const WALL_ADS: readonly WallAd[] = WALL_SOURCE.length
  ? Array.from(
      { length: Math.ceil(MIN_WALL_SLOTS / WALL_SOURCE.length) },
      () => WALL_SOURCE,
    ).flat()
  : [];

export const WORKFLOW_STEPS = [
  {
    sticker: brandBrain,
    title: "Your brand, learned in seconds",
    copy: "Drop your website. Your agents learn your products, from treats to toys, plus your packshots, colors, fonts and tone, in a Brand Brain every ad follows.",
    visual: { kind: "brand-learning" },
  },
  {
    sticker: research,
    title: "Know which pet ads already sell",
    copy: "Your agents study the pet brands in your category in the Meta Ad Library: the ads that reach the most people and run the longest, so you start from what already works.",
    visual: { kind: "research-activity" },
  },
  {
    sticker: ideation,
    title: "Get angles with a reason to work",
    copy: "Your agents turn that research into 3 to 5 angles for your products, each linked to the pet ads it came from. Approve the ones you like in one tap.",
    visual: { kind: "angle-proposals" },
  },
  {
    sticker: create,
    title: "Pet ads in your brand, ready to launch",
    copy: "Every approved angle becomes static ads in your colors, fonts and tone, in every Meta format, with the ad copy written.",
    visual: { kind: "ad-formats" },
  },
  {
    sticker: analyze,
    title: "See which ads actually sell",
    copy: "Connect your Meta ad account in read-only mode. Spend, purchases and ROAS come back for every ad, and your next campaign starts from the winners.",
    visual: { kind: "ad-performance" },
  },
] as const satisfies readonly WorkflowStep[];

/** The research feed shown in step 2: what Atlas and Milo do between a brief and angles ready to review. */
export const RESEARCH_ACTIVITY: readonly ActivityLine[] = [
  { agent: "atlas", text: "Atlas is working on your direction" },
  {
    agent: "atlas",
    text: "Searching Meta ads for pet brands in your category",
  },
  {
    agent: "atlas",
    text: "Verified 8 relevant competitor ads from 3 advertisers",
  },
  { agent: "milo", text: "Developing angle proposals" },
  { agent: "atlas", text: "Condensing research to fit the model's context" },
  { agent: "milo", text: "Developing angle proposals" },
  {
    agent: "atlas",
    text: "Corrected a step that did not pass the evidence checks",
    muted: true,
  },
  { agent: "milo", text: "Developing angle proposals" },
  { agent: "atlas", text: "Creative angles are ready for your review" },
];

/** The site and findings shown in step 1. Illustrative, not a real brand. */
export const BRAND_LEARNING_URL = "yourpetbrand.com";
export const BRAND_FINDINGS: readonly BrandFinding[] = [
  {
    kind: "palette",
    label: "Colors",
    colors: ["#f2a33a", "#2b2b2b", "#fff4e0", "#7aa874"],
  },
  { kind: "text", label: "Fonts", value: "Serif headlines, clean sans body" },
  { kind: "text", label: "Voice", value: "Warm, playful, vet-approved" },
  { kind: "text", label: "Products", value: "12 products found" },
];

/** The angles shown in step 3, one card at a time. */
export const ANGLE_PROPOSALS: readonly AngleProposal[] = [
  {
    title: "Dinner shouldn't need a kitchen reset",
    source: "From 3 competitor ads",
  },
  { title: "Small bites for small dogs", source: "From 5 competitor ads" },
  { title: "The 91% beef proof", source: "From 2 competitor ads" },
];

/** The formats shown in step 4: one approved angle, made for each Meta placement. */
export const AD_FORMATS: readonly FormatAd[] = [
  { aspect: "1:1", src: "/landing/ad-sundays-nibble-dinner.webp" },
  { aspect: "4:5", src: "/landing/ad-sundays-beef-inspector.webp" },
  { aspect: "9:16", src: "/landing/ad-sundays-bow-story.webp" },
];

/** The dashboard rows shown in step 5. Sample numbers, not a customer's results. */
export const AD_PERFORMANCE: readonly PerformanceRow[] = [
  {
    title: "Beef inspector",
    src: "/landing/ad-sundays-beef-inspector.webp",
    spend: "$212",
    roas: "3.4x",
    isWinner: true,
  },
  {
    title: "Small bites",
    src: "/landing/ad-sundays-small-bites.webp",
    spend: "$148",
    roas: "2.1x",
  },
  {
    title: "Kitchen reset",
    src: "/landing/ad-sundays-kitchen-reset.webp",
    spend: "$96",
    roas: "1.2x",
  },
];

/** What the agents do with step 5's results: they learn from the winners and propose the next round. */
export const PERFORMANCE_FOLLOW_UP: readonly ActivityLine[] = [
  { agent: "atlas", text: "Beef inspector is your winner at 3.4x ROAS" },
  { agent: "atlas", text: "Suggesting to pause Kitchen reset at 1.2x ROAS" },
  { agent: "milo", text: "Drafting 3 new variants of your winner" },
  { agent: "atlas", text: "Your next angles will build on what worked" },
];

// Placeholders in brackets: replace them with the numbers from a real research run.
export const SOURCE_PROOF = {
  competitorAd: { label: "Competitor pet ad from the research" },
  competitorStats: "Running [N] days · [N] variants",
  angle: "[The angle your agents proposed]",
  angleSource: "Source: [N] competitor ads",
  yourAd: { label: "The ad Narrativee made from it" },
} as const satisfies {
  readonly competitorAd: MediaSlotContent;
  readonly competitorStats: string;
  readonly angle: string;
  readonly angleSource: string;
  readonly yourAd: MediaSlotContent;
};
