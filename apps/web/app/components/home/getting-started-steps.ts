/** Meta setup state as far as the checklist cares; "unavailable" hides the step. */
export type MetaSetup =
  | "ready"
  | "needs_account"
  | "disconnected"
  | "unavailable";

/** What a step's button does: open a page or open the New Campaign dialog. */
export type StepAction =
  | { readonly kind: "link"; readonly href: string }
  | { readonly kind: "create_campaign" };

export interface GettingStartedStep {
  readonly id: "brand_brain" | "campaign" | "creative" | "meta";
  readonly title: string;
  readonly description: string;
  readonly cta: string;
  readonly action: StepAction;
  readonly isDone: boolean;
}

export interface GettingStartedInput {
  readonly hasBrandBrain: boolean;
  readonly firstCampaignId: string | null;
  readonly creativeCount: number;
  readonly meta: MetaSetup;
}

/** The new-user checklist in order: quick wins first, Meta (the hardest step) last. */
export function buildGettingStartedSteps(
  input: GettingStartedInput,
): GettingStartedStep[] {
  const steps: GettingStartedStep[] = [
    {
      id: "brand_brain",
      title: "Review your Brand Brain",
      description:
        "Check the products and audience Narrativee learned from your website.",
      cta: "Open Brand Brain",
      action: { kind: "link", href: "/workspace/brand-brain" },
      isDone: input.hasBrandBrain,
    },
    {
      id: "campaign",
      title: "Create your first campaign",
      description: "Pick a goal and let your creative team plan the ads.",
      cta: "New campaign",
      action: { kind: "create_campaign" },
      isDone: input.firstCampaignId !== null,
    },
    {
      id: "creative",
      title: "Generate your first creative",
      description: "Open your campaign and create an ad in the Studio.",
      cta: "Create a creative",
      action: input.firstCampaignId
        ? {
            kind: "link",
            href: `/workspace/campaigns/${input.firstCampaignId}`,
          }
        : { kind: "create_campaign" },
      isDone: input.creativeCount > 0,
    },
  ];
  if (input.meta === "unavailable") return steps;
  return [
    ...steps,
    {
      id: "meta",
      title:
        input.meta === "needs_account"
          ? "Choose your Meta ad account"
          : "Connect Meta Ads",
      description: "See which creatives bring in sales, synced every day.",
      cta: input.meta === "needs_account" ? "Choose account" : "Connect Meta",
      action: { kind: "link", href: "/workspace/integrations" },
      isDone: input.meta === "ready",
    },
  ];
}
