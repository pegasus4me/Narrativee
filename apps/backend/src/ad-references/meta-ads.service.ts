import { z } from "zod";
import { AdReferenceError, type AdReference } from "./ad-references.types";

const resultsSchema = z.object({
  data: z.array(z.unknown()),
  paging: z
    .object({
      cursors: z.object({ after: z.string().optional() }).optional(),
      next: z.string().optional(),
    })
    .optional(),
});
const adSchema = z.object({
  id: z.string().regex(/^\d+$/),
  page_name: z.string().nullish(),
  ad_creative_bodies: z.array(z.string()).nullish(),
});

export function normalizeMetaAdSearch(value: unknown) {
  const data = resultsSchema.parse(value);
  const items = data.data.flatMap((raw) => {
    const parsed = adSchema.safeParse(raw);
    if (!parsed.success) return [];
    const ad = parsed.data;
    return [
      {
        id: ad.id,
        advertiser: ad.page_name || "Advertiser",
        text: (ad.ad_creative_bodies ?? []).join("\n\n").slice(0, 4000),
        imageUrl: null,
        videoUrl: null,
        // Snapshot URLs can contain the access token; return a public permalink.
        sourceUrl: `https://www.facebook.com/ads/library/?id=${ad.id}`,
        active: true,
      } satisfies AdReference,
    ];
  });
  return {
    items: [...new Map(items.map((ad) => [ad.id, ad])).values()],
    cursor: data.paging?.next ? data.paging.cursors?.after || null : null,
  };
}

export async function searchMetaAds(
  input: {
    query: string;
    country: string;
    cursor?: string;
    mediaType?: "ALL" | "IMAGE" | "VIDEO" | "MEME" | "NONE";
    publisherPlatforms?: string[];
    languages?: string[];
    dateMin?: string;
    dateMax?: string;
    exactPhrase?: boolean;
  },
  token: string,
) {
  const url = new URL("https://graph.facebook.com/v25.0/ads_archive");
  url.search = new URLSearchParams({
    search_terms: input.query,
    ad_reached_countries: JSON.stringify([input.country]),
    ad_type: "ALL",
    ad_active_status: "ACTIVE",
    media_type: input.mediaType ?? "ALL",
    fields: "id,page_name,ad_creative_bodies",
    limit: "24",
    ...(input.publisherPlatforms?.length
      ? { publisher_platforms: input.publisherPlatforms.join(",") }
      : {}),
    ...(input.languages?.length
      ? { languages: JSON.stringify(input.languages) }
      : {}),
    ...(input.dateMin ? { ad_delivery_date_min: input.dateMin } : {}),
    ...(input.dateMax ? { ad_delivery_date_max: input.dateMax } : {}),
    ...(input.exactPhrase ? { search_type: "KEYWORD_EXACT_PHRASE" } : {}),
    ...(input.cursor ? { after: input.cursor } : {}),
  }).toString();
  let response: Response;
  try {
    response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw new AdReferenceError(
      502,
      "Meta could not be reached. Please retry shortly.",
    );
  }
  const data: unknown = await response.json().catch(() => null);
  const error = z
    .object({ error: z.object({ code: z.number() }) })
    .safeParse(data);
  if (!response.ok || error.success) {
    const code = error.success ? error.data.error.code : null;
    if (
      code === 190 ||
      code === 10 ||
      code === 200 ||
      response.status === 401 ||
      response.status === 403
    )
      throw new AdReferenceError(
        503,
        "Meta Ad Library access is unavailable. Ask the workspace administrator to check the token and Ad Library permissions.",
      );
    throw new AdReferenceError(
      response.status === 429 || [4, 17, 32, 613].includes(code ?? -1)
        ? 429
        : 502,
      "Meta could not complete your search. Please retry shortly.",
    );
  }
  try {
    return normalizeMetaAdSearch(data);
  } catch {
    throw new AdReferenceError(
      502,
      "Meta returned an unreadable result. Please retry.",
    );
  }
}
