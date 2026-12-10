import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { searchCompanyAdsPage } from "../../ad-references/ad-references.service";
import type { AdReference } from "../../ad-references/ad-references.types";
import { meteredTool } from "../../usage/tools";
import { buildAdConcepts, summarizeAccount } from "../winners/ad-concepts";
import { errorResult, jsonResult, runBillable } from "./tool-result";

// About 30 ads per page, so up to ~300 ads: enough for brands with 25–200 active ads.
const MAX_AD_PAGES = 10;
const DEFAULT_TOP = 15;
const MAX_TOP = 40;

/** Reads every active ad of a page (impression order) through treg, page by page. */
async function readActiveAds(
  pageId: string,
  country: string,
  tregToken: string,
): Promise<{ ads: AdReference[]; isPartial: boolean }> {
  const ads = new Map<string, AdReference>();
  let cursor: string | undefined;
  for (let page = 0; page < MAX_AD_PAGES; page++) {
    const result = await meteredTool("treg:companyAds", () =>
      searchCompanyAdsPage(pageId, tregToken, { country, cursor }),
    );
    for (const ad of result.items) if (!ads.has(ad.id)) ads.set(ad.id, ad);
    if (!result.cursor || result.items.length === 0)
      return { ads: [...ads.values()], isPartial: false };
    cursor = result.cursor;
  }
  return { ads: [...ads.values()], isPartial: true };
}

/** Registers competitor_winners: every active ad of a page, grouped and scored into concepts. */
export function registerCompetitorWinners(server: McpServer, userId: string): void {
  server.registerTool(
    "competitor_winners",
    {
      title: "Score a competitor's active Meta ads",
      description:
        "Reads every active ad a Facebook page runs in one country and groups them into concepts (one per message). Each concept is scored on four Ad Library signals: days live, best position in Meta's impression order, copies Meta groups under it, and relaunch waves. Status: proven, scaling, long_runner, steady or testing. Also returns account patterns: launch rhythm, format and creator-style mix of winners vs all, most pushed landing pages. Never implies spend or sales. Use view_creatives on the imageUrl of the top concepts to read their visual hooks.",
      inputSchema: {
        page_id: z.string().regex(/^\d{1,30}$/),
        country: z
          .string()
          .regex(/^[A-Z]{2}$/)
          .default("US"),
        top: z.number().int().min(1).max(MAX_TOP).default(DEFAULT_TOP),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ page_id, country, top }) => {
      const tregToken = process.env.TREG_TOKEN;
      if (!tregToken) return errorResult("Ad Library access is not configured on this server.");
      return runBillable(userId, "competitor_winners", async () => {
        const now = Date.now();
        const { ads, isPartial } = await readActiveAds(page_id, country, tregToken);
        if (ads.length === 0)
          return jsonResult({
            pageId: page_id,
            country,
            activeAds: 0,
            note: "No active ads in this country. Try another country or check the page id.",
          });
        const concepts = buildAdConcepts(ads, now);
        return jsonResult({
          pageId: page_id,
          advertiser: ads[0].advertiser,
          country,
          readAt: new Date(now).toISOString().slice(0, 10),
          isPartial,
          summary: summarizeAccount(ads, concepts, now),
          concepts: concepts.slice(0, top),
          limits:
            "Active ads only. The Ad Library shows no spend or results; impression order is Meta's and approximate.",
        });
      });
    },
  );
}
