export const trialDays = 7;

export const PLAN_CREDITS: Record<string, number> = {
  starter: 2000,
  pro: 7000,
};

// Only models the backend can generate with today (see backend studio/media-models.ts).
const imageModels = [{ name: "GPT Image 2", logo: "/openai.svg" }] as const;

// Marketing features; price and allowance values are served by /api/billing/plans.
export const pricingPlans = [
  {
    name: "Starter",
    description: "For your brand’s next chapter.",
    monthlyPrice: 19,
    imageModels,
    features: [
      "2,000 credits every month",
      "1 seat included",
      "A Brand Brain built from your website",
      "AI creative team in the Studio",
      "Ads and posts in square, portrait and landscape",
      "Meta ad copy written with every visual",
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
    monthlyPrice: 49,
    imageModels,
    features: [
      "7,000 credits every month",
      "4 seats included",
      "Everything in Starter, plus…",
      "3.5× the credits for recurring campaigns",
      "Priority support",
      "Early access to new features",
    ],
  },
  {
    name: "Custom",
    description: "For a whole world of brands.",
    monthlyPrice: null,
    imageModels: [],
    features: [
      "A plan built around your business",
      "15 seats included",
      "Creative workflows for your team",
      "Brand context for every brief",
      "Help getting your team started",
      "A direct line to our team",
      "Priority support",
      "Access to new features",
      "Let’s shape what you need together",
    ],
  },
] as const;
