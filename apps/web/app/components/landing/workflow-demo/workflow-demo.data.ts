/** One step of the product the landing demo plays, in the order the app runs them. */
export type DemoPhase =
  | "brand"
  | "campaign"
  | "research"
  | "angles"
  | "ads"
  | "results";

export interface DemoStep {
  readonly phase: DemoPhase;
  readonly label: string;
  readonly caption: string;
  readonly durationMs: number;
}

export const DEMO_STEPS: readonly DemoStep[] = [
  {
    phase: "brand",
    label: "Brand Brain",
    caption: "Reading glowskin.co",
    durationMs: 3800,
  },
  {
    phase: "campaign",
    label: "Campaign",
    caption: "Objective and product",
    durationMs: 3000,
  },
  {
    phase: "research",
    label: "Research",
    caption: "Ranking competitor ads from the Meta Ad Library",
    durationMs: 3600,
  },
  {
    phase: "angles",
    label: "Angles",
    caption: "You keep the angles worth running",
    durationMs: 3600,
  },
  {
    phase: "ads",
    label: "Ads",
    caption: "Ads and Meta copy, in your brand",
    durationMs: 4400,
  },
  {
    phase: "results",
    label: "Results",
    caption: "Meta results per creative",
    durationMs: 3800,
  },
];

export const DEMO_BRAND = {
  name: "Glowskin",
  website: "glowskin.co",
  colors: ["#f6d9c4", "#e9a98b", "#9fbf9b", "#2b2622"],
  fonts: ["Fraunces", "Inter"],
  tone: ["Warm", "Honest", "No filter"],
  products: [
    { name: "Vitamin C serum", tint: "#f1d3bd" },
    { name: "Gentle cleanser", tint: "#dfe8dc" },
    { name: "Starter kit", tint: "#ece3f3" },
  ],
} as const;

export const DEMO_OBJECTIVES = [
  "Sales",
  "Product launch",
  "Leads",
  "Awareness",
] as const;

export const DEMO_CAMPAIGN = {
  objective: "Sales",
  product: "Vitamin C serum",
  details: ["United States", "−20% offer"],
} as const;

export interface DemoCompetitorAd {
  readonly advertiser: string;
  readonly reach: string;
  readonly days: number;
  readonly variants: number;
  readonly tint: string;
  readonly rank?: number;
}

export const DEMO_COMPETITOR_ADS: readonly DemoCompetitorAd[] = [
  {
    advertiser: "Luma",
    reach: "1.2M",
    days: 94,
    variants: 12,
    tint: "#e3ebe4",
    rank: 1,
  },
  { advertiser: "Dewy", reach: "84K", days: 12, variants: 2, tint: "#ece7e1" },
  {
    advertiser: "Sola",
    reach: "640K",
    days: 61,
    variants: 8,
    tint: "#f1e6dc",
    rank: 2,
  },
  { advertiser: "Pura", reach: "31K", days: 7, variants: 1, tint: "#e8e4ee" },
  {
    advertiser: "Mira",
    reach: "410K",
    days: 47,
    variants: 6,
    tint: "#efe3e6",
    rank: 3,
  },
  { advertiser: "Nuvo", reach: "52K", days: 19, variants: 3, tint: "#e2e8ee" },
];

export interface DemoAngle {
  readonly title: string;
  readonly hook: string;
  readonly source: string;
  readonly isSelected: boolean;
}

export const DEMO_ANGLES: readonly DemoAngle[] = [
  {
    title: "Before / after",
    hook: "Show 28 days of real skin, no filter.",
    source: "Luma · 94 days",
    isSelected: true,
  },
  {
    title: "Routine in 3 steps",
    hook: "The whole routine in under 2 minutes.",
    source: "Sola · 61 days",
    isSelected: true,
  },
  {
    title: "Ingredient science",
    hook: "15% vitamin C, explained by a chemist.",
    source: "Mira · 47 days",
    isSelected: false,
  },
];

export interface DemoAd {
  readonly angle: string;
  readonly format: string;
  readonly aspect: string;
  readonly headline: string;
  readonly primaryText: string;
  readonly background: string;
}

export const DEMO_ADS: readonly DemoAd[] = [
  {
    angle: "Before / after",
    format: "1:1",
    aspect: "aspect-square",
    headline: "28 days. Same mirror.",
    primaryText: "Real skin, no filter. See what 4 weeks of Glowskin does.",
    background: "linear-gradient(160deg,#f6d9c4,#e9a98b)",
  },
  {
    angle: "Routine in 3 steps",
    format: "4:5",
    aspect: "aspect-[4/5]",
    headline: "Cleanse. Serum. Glow.",
    primaryText: "Your whole routine in under 2 minutes. 20% off this week.",
    background: "linear-gradient(160deg,#dfe8dc,#9fbf9b)",
  },
];

export interface DemoResult {
  readonly creative: string;
  readonly spend: string;
  readonly purchases: number;
  readonly roas: string;
  readonly isBest: boolean;
}

export const DEMO_RESULTS: readonly DemoResult[] = [
  {
    creative: "28 days. Same mirror.",
    spend: "$420",
    purchases: 38,
    roas: "3.4×",
    isBest: true,
  },
  {
    creative: "Cleanse. Serum. Glow.",
    spend: "$390",
    purchases: 21,
    roas: "2.1×",
    isBest: false,
  },
];
