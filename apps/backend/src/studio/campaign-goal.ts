export const campaignGoalIds = [
  "sales",
  "launch",
  "leads",
  "awareness",
] as const;

export type CampaignGoal = (typeof campaignGoalIds)[number];

export function campaignGoalObjective(goal: CampaignGoal) {
  const objectives: Record<CampaignGoal, string> = {
    sales: "Sell more. Find creative angles that encourage purchases.",
    launch:
      "Launch a product. Introduce a product and give people a reason to try it.",
    leads: "Get leads. Encourage people to enquire, sign up or book.",
    awareness:
      "Build brand awareness. Help new audiences discover and remember your brand.",
  };
  return objectives[goal];
}
