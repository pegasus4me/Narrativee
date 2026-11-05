import { z } from "zod";

// Meta's official Ad Library API only matches ad text, which brands rarely fill with their own
// name; this provider searches the Ad Library's page directory by name instead.
const PAGE_SEARCH_ENDPOINT =
  "scrapecreators.x.v1-facebook-adlibrary-search-companies";
// About $0.002 per call; the cap stops a repriced provider from charging more.
const MAX_COST_USD = 0.01;
const MAX_PAGES_PER_SEARCH = 8;

/** One Facebook page from the Ad Library directory, with what tells a brand from its namesakes. */
export interface MetaPageCandidate {
  readonly pageId: string;
  readonly name: string;
  readonly category: string | null;
  readonly verified: boolean;
  readonly likes: number | null;
  readonly instagram: string | null;
}

const resultSchema = z.object({
  page_id: z.string().regex(/^\d{1,30}$/),
  name: z.string(),
  category: z.string().nullish(),
  verification: z.string().nullish(),
  likes: z.number().nullish(),
  ig_username: z.string().nullish(),
  page_is_deleted: z.boolean().nullish(),
});

/** Parses the provider response into live pages, keeping the most followed first. */
export function parsePageCandidates(raw: unknown): MetaPageCandidate[] {
  const results = z
    .object({ searchResults: z.array(z.unknown()) })
    .safeParse(raw);
  if (!results.success) return [];
  return results.data.searchResults
    .flatMap((item) => {
      const page = resultSchema.safeParse(item);
      if (!page.success || page.data.page_is_deleted) return [];
      return [
        {
          pageId: page.data.page_id,
          name: page.data.name,
          category: page.data.category ?? null,
          verified: page.data.verification === "BLUE_VERIFIED",
          likes: page.data.likes ?? null,
          instagram: page.data.ig_username ?? null,
        },
      ];
    })
    .sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0))
    .slice(0, MAX_PAGES_PER_SEARCH);
}

/**
 * Searches Facebook pages by brand name through treg, or returns null when the server has no
 * TREG_TOKEN. Not charged to the customer, like the scan's other discovery searches.
 */
export function metaPageSearch():
  | ((brand: string) => Promise<MetaPageCandidate[]>)
  | null {
  const token = process.env.TREG_TOKEN;
  if (!token) return null;
  return async (brand) => {
    const url = new URL(`https://treg.to/call/${PAGE_SEARCH_ENDPOINT}`);
    url.searchParams.set("query", brand);
    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
      headers: {
        "X-Treg-Token": token,
        "X-Treg-Route-Max-Cost": String(MAX_COST_USD),
      },
    });
    if (!response.ok)
      throw new Error(`Page search failed (HTTP ${response.status}).`);
    return parsePageCandidates(await response.json());
  };
}
