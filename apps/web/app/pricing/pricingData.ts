export const trialDays = 14;

export const PLAN_CREDITS: Record<string, number> = {
  starter: 2000,
  pro: 7000,
};

// Marketing features; price and allowance values are served by /api/billing/plans.
export const pricingPlans = [
  {
    name: "Starter",
    description: "For your brand’s next chapter.",
    monthlyPrice: 80,
    yearlyPrice: 768,
    features: [
      "2,000 credits every month",
      "1 seat included",
      "A Brand Brain built from your website",
      "AI creative team in the Studio",
      "Competitor ad research from the Meta Ad Library",
      "Learns from the top-performing ads in your market",
      "Meta ad results tracked per creative",
      "Editable text and graphics",
      "Export ready-to-share PNGs",
    ],
  },
  {
    name: "Pro",
    description: "For brands finding their rhythm.",
    monthlyPrice: 150,
    yearlyPrice: 1440,
    features: [
      "7,000 credits every month",
      "4 seats included",
      "Everything in Starter, plus…",
      "3.5× the credits for recurring campaigns",
      "Priority support",
      "Early access to new features",
    ],
  },
] as const;
