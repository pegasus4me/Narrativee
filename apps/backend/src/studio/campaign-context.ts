import { z } from "zod";

const MAX_MARKETS = 25;

/** Tabs opened before campaigns moved to several countries still send a single "market". */
function foldLegacyMarket(value: unknown): unknown {
  if (typeof value !== "object" || value === null || !("market" in value))
    return value;
  const { market, ...context } = value;
  return "markets" in context || typeof market !== "string"
    ? context
    : { ...context, markets: [market] };
}

export const campaignContextSchema = z.preprocess(
  foldLegacyMarket,
  z
    .object({
      platforms: z
        .array(z.enum(["facebook", "instagram", "tiktok"]))
        .min(1)
        .max(1)
        .refine((values) => !values.includes("tiktok"), {
          message: "TikTok is not available yet.",
        })
        .refine((values) => new Set(values).size === values.length, {
          message: "Choose each platform only once.",
        })
        .optional(),
      format: z.literal("image").optional(),
      markets: z
        .array(z.string().regex(/^[A-Z]{2}$/))
        .min(1)
        .max(MAX_MARKETS)
        .refine((values) => new Set(values).size === values.length, {
          message: "Choose each country only once.",
        })
        .optional(),
      startDate: z.iso.date().optional(),
      endDate: z.iso.date().optional(),
      offer: z.enum(["regular_price", "promotion"]).optional(),
      discountPercent: z.number().int().min(1).max(99).optional(),
    })
    .strict()
    .superRefine((context, issue) => {
      if (Boolean(context.startDate) !== Boolean(context.endDate))
        issue.addIssue({
          code: "custom",
          path: ["endDate"],
          message: "Choose both campaign dates.",
        });
      if (
        context.startDate &&
        context.endDate &&
        context.endDate < context.startDate
      )
        issue.addIssue({
          code: "custom",
          path: ["endDate"],
          message: "The campaign end must be on or after its start.",
        });
      if (
        context.discountPercent !== undefined &&
        context.offer !== "promotion"
      )
        issue.addIssue({
          code: "custom",
          path: ["discountPercent"],
          message: "A discount requires a promotion.",
        });
    }),
);

export type CampaignContext = z.infer<typeof campaignContextSchema>;

export function campaignContextObjective(context: CampaignContext = {}) {
  const details = [];
  if (context.platforms?.length)
    details.push(
      `Distribution platform: ${context.platforms[0]}. Use Meta Ad Library only for competitor-ad research; do not use TikTok or other platforms as ad evidence.`,
    );
  if (context.format === "image")
    details.push(
      "Creative format: static image. Propose image concepts, not video scripts.",
    );
  if (context.markets?.length) {
    const names = new Intl.DisplayNames(["en"], { type: "region" });
    const markets = context.markets
      .map((code) => `${names.of(code)} (${code})`)
      .join(", ");
    details.push(
      `Target market${context.markets.length > 1 ? "s" : ""}: ${markets}.`,
    );
  }
  if (context.startDate && context.endDate)
    details.push(
      `Campaign period: ${context.startDate} to ${context.endDate}.`,
    );
  if (context.offer === "regular_price")
    details.push("Offer: regular price; no promotion.");
  if (context.offer === "promotion")
    details.push(
      context.discountPercent !== undefined
        ? `Offer: ${context.discountPercent}% discount.`
        : "Offer: promotion; details not specified. Do not invent a discount.",
    );
  return details.join(" ");
}
