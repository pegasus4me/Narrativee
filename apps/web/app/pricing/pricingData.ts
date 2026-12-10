export const trialDays = 14;

export const PLAN_CREDITS: Record<string, number> = {
  starter: 2000,
  pro: 7000,
  growth: 20000,
};

/** Billing key for each card; "growth" is sold on a call, not through checkout. */
export type PricingPlanKey = "starter" | "pro" | "growth";

// Marketing features; price and allowance values are served by /api/billing/plans.
// Ad counts assume ~50 credits per ad (one image is ~21) to cover research and strategist runs.
// The "credits every month" feature is drawn on the card with the live allowance.
export const pricingPlans = [
  {
    key: "starter",
    name: "Autopilot",
    adSpend: "Under $6k/mo Meta ad spend",
    description: "Your AI strategist picks the test, you approve.",
    monthlyPrice: 99,
    yearlyPrice: 950,
    features: [
      "About 30 ready-to-run ads a month",
      "A daily AI strategist that picks your next test",
      "Competitor intel: their ads, the ones they keep running, and their hooks",
      "Ad results tracked per creative",
      "Also: market trends, comment monitoring and the words your customers react to",
      "Trial: $20 in credits and a free 30-minute strategist call",
      "2,000 credits every month",
      "1 brand, 1 seat",
    ],
  },
  {
    key: "pro",
    name: "Pro",
    adSpend: "$6k–$20k/mo Meta ad spend",
    description: "Autopilot, plus a human strategist every week.",
    monthlyPrice: 250,
    yearlyPrice: 2400,
    features: [
      "About 100 ready-to-run ads a month",
      "Everything in Autopilot, plus…",
      "A weekly 30-minute call with a creative strategist",
      "Review last week’s results and pick the next test together",
      "7,000 credits every month",
      "4 seats, priority support",
    ],
  },
  {
    key: "growth",
    name: "Growth",
    adSpend: "$20k+/mo Meta ad spend",
    description: "A creative strategist working on your brand.",
    monthlyPrice: 700,
    yearlyPrice: null,
    features: [
      "About 300 ready-to-run ads a month",
      "Everything in Pro, plus…",
      "A dedicated strategist who writes your briefs and approves your ads",
      "Direct line to your strategist on Slack or WhatsApp",
      "Monthly review of your ads and your competitors’ ads",
      "20,000 credits every month",
      "Multiple brands, unlimited seats",
    ],
  },
] as const satisfies readonly {
  key: PricingPlanKey;
  name: string;
  adSpend: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number | null;
  features: readonly string[];
}[];
