import { z } from "zod";

/** At most this many competitors are found automatically; the user can add more in Brand Brain. */
export const MAX_DISCOVERED_COMPETITORS = 10;

const DOMAIN_PATTERN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;

/** Reduces a URL or host to its bare domain ("https://www.Acme.com/shop" → "acme.com"), or null. */
export function normalizeDomain(value: string): string | null {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  try {
    const host = new URL(
      trimmed.includes("://") ? trimmed : `https://${trimmed}`,
    ).hostname.replace(/^www\./, "");
    return DOMAIN_PATTERN.test(host) ? host : null;
  } catch {
    return null;
  }
}

/** Reduces "@brand", "tiktok.com/@brand" or "brand" to "brand", or null when it is not a valid handle. */
export function normalizeTiktokHandle(value: string): string | null {
  const handle = value
    .trim()
    .replace(/^https?:\/\/(www\.)?tiktok\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");
  return /^[A-Za-z0-9_.]{2,24}$/.test(handle) ? handle : null;
}

const optionalText = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(
    (value) => (typeof value === "string" && !value.trim() ? null : value),
    schema.nullable(),
  );

/** What a user may set on a competitor in Brand Brain. */
export const competitorInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  type: z.enum(["direct", "substitute"]),
  metaPageId: optionalText(z.string().trim().regex(/^\d{1,30}$/)),
  domain: optionalText(
    z
      .string()
      .transform((value, context) => {
        const domain = normalizeDomain(value);
        if (!domain)
          context.addIssue({ code: "custom", message: "Enter a valid domain" });
        return domain ?? "";
      }),
  ),
  tiktokHandle: optionalText(
    z.string().transform((value, context) => {
      const handle = normalizeTiktokHandle(value);
      if (!handle)
        context.addIssue({
          code: "custom",
          message: "Enter a valid TikTok handle",
        });
      return handle ?? "";
    }),
  ),
});
export type CompetitorInput = z.infer<typeof competitorInputSchema>;

/** A competitor as the discovery agent submits it. */
export interface DiscoveredCompetitor {
  readonly name: string;
  readonly domain: string | null;
  readonly metaPageId: string | null;
  readonly type: "direct" | "substitute";
}
