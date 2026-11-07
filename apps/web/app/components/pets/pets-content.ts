// Copy for the /pets landing. Offer and reasoning: docs/research/pet-offer-2026-11-04.md.

/** One cost a pet brand pays when its ads go stale. */
export interface PainPoint {
  readonly title: string;
  readonly copy: string;
}

/** What a pet brand uses for creative today, and where it falls short. */
export interface Alternative {
  readonly name: string;
  readonly shortfall: string;
}

/** One thing a pet brand gets. Only list what the product does today. */
export interface OfferItem {
  readonly title: string;
  readonly copy: string;
}

export const PAIN_POINTS = [
  {
    title: "CPA creeps up",
    copy: "Your winning ads go stale in 1–3 weeks, and only about 1 in 20 new creatives becomes a winner. Without enough fresh ads, every sale costs more.",
  },
  {
    title: "You become the art director",
    copy: "Briefs, follow-ups, rounds of changes. Hours a week you should spend on the brand, not on chasing creatives.",
  },
  {
    title: "Growth waits on creatives",
    copy: "A new treat, a Q4 push, a subscribe-and-save offer: you can't scale spend when you only have five ads to run.",
  },
] as const satisfies readonly PainPoint[];

export const ALTERNATIVES = [
  {
    name: "Agency",
    shortfall: "$5k+ a month, 2–3 weeks per batch, and it still needs your brief.",
  },
  {
    name: "Freelancer",
    shortfall: "Cheaper, but hit or miss, and you're still the one directing.",
  },
  {
    name: "Canva or in-house",
    shortfall: "Eats your time, and quality depends on who had a free afternoon.",
  },
  {
    name: "Generic AI ad tools",
    shortfall: "Made for every brand, so the ads look like every brand. No research behind them.",
  },
] as const satisfies readonly Alternative[];

export const OFFER_ITEMS = [
  {
    title: "Your brand, learned from your site",
    copy: "Drop your website. Products, packshots, colors, fonts and tone go into a Brand Brain every ad follows.",
  },
  {
    title: "Built from what wins in pet",
    copy: "Your agents study the pet ads running longest in the Meta Ad Library and turn them into angles for your products.",
  },
  {
    title: "Ready-to-launch static ads",
    copy: "On-brand ads in every Meta format, with the copy written. No briefs, no rounds of changes.",
  },
  {
    title: "The next batch starts from your winners",
    copy: "Connect Meta read-only. Spend, purchases and ROAS come back per ad, so new creatives build on what sold.",
  },
] as const satisfies readonly OfferItem[];

export const PILOT_EMAIL = "contact@narrativee.com";
