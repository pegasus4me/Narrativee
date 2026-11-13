/** One row of the agency / freelancer / Narrativee comparison on the pricing page. */
export interface ComparisonRow {
  readonly label: string;
  readonly agency: string;
  readonly freelancer: string;
  readonly superside: string;
  readonly kimp: string;
  readonly narrativee: string;
}

/** Placeholder swapped for the Starter monthly price, so the table never drifts from the plans. */
export const STARTER_PRICE_TOKEN = "{price}";

// Every value except Narrativee's is an estimate from public sources, not a quote.
/** The alternatives compared with Narrativee, in column order. Brand names are not translated. */
export const COMPARISON_COLUMNS = [
  { key: "agency", label: "Agency", isTranslated: true },
  { key: "freelancer", label: "Freelancer", isTranslated: true },
  { key: "superside", label: "Superside", isTranslated: false },
  { key: "kimp", label: "Kimp", isTranslated: false },
] as const;

export const COMPARISON_ROWS: readonly ComparisonRow[] = [
  {
    label: "Monthly cost",
    agency: "$2,000 to $5,000+",
    freelancer: "$500 to $2,000",
    superside: "$5,000 to $15,000+",
    kimp: "$600 to $1,700",
    narrativee: "From ${price}",
  },
  {
    label: "Time to your first ads",
    agency: "2 to 4 weeks",
    freelancer: "1 to 2 weeks",
    superside: "A few days after onboarding",
    kimp: "1 to 4 days",
    narrativee: "The same day",
  },
  {
    label: "Competitor ad research",
    agency: "Depends on the retainer",
    freelancer: "Rarely included",
    superside: "On request, with strategy services",
    kimp: "No, you write the brief",
    narrativee: "Included, from the Meta Ad Library",
  },
  {
    label: "Learns from your ad results",
    agency: "Monthly reports",
    freelancer: "Only if you share the numbers",
    superside: "Only if you share the numbers",
    kimp: "Only if you share the numbers",
    narrativee: "Tracks results per creative",
  },
  {
    label: "New ads when you need them",
    agency: "Limited by the retainer",
    freelancer: "Limited by their schedule",
    superside: "Within your plan’s hours",
    kimp: "A few requests at a time",
    narrativee: "Any time, within your credits",
  },
  {
    label: "Commitment",
    agency: "3 to 6 month contracts",
    freelancer: "Per project",
    superside: "Annual contract",
    kimp: "Monthly",
    narrativee: "Monthly, cancel anytime",
  },
];
