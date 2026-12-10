import assert from "node:assert/strict";
import type { AgentRespond } from "../src/studio/agent-collaboration";
import type {
  CompetitorAd,
  HarnessContext,
} from "../src/studio/harness/harness.schema";
import { TregClient } from "../src/studio/harness/treg.client";

export const context: HarnessContext = {
  brandId: "brand",
  brandName: "Haircare",
  product: {
    id: "product",
    name: "Hair cream",
    description: "A cream for curly hair",
  },
  category: "Curly hair care",
  markets: ["FR"],
  brandBrain: { approvedRules: ["Never promise medical results"] },
  priorResearch: null,
  leadModel: "test",
  creativeModel: "test",
};
// Saved in Brand Brain: the run reads each page's ads, it never looks for competitors.
export const competitorContext: HarnessContext = {
  ...context,
  competitors: [
    ["Curl competitor", "111"],
    ["Coil Lab", "222"],
    ["Wave House", "333"],
  ].map(([name, metaPageId]) => ({
    name: name!,
    type: "direct" as const,
    domain: null,
    metaPageId: metaPageId!,
  })),
};
export const sources = [
  { url: "https://example.com/product", title: "Product" },
  { url: "https://example.com/ads", title: "Ads" },
];
export const competitorAd: CompetitorAd = {
  id: "123456789",
  advertiser: "Curl competitor",
  relationship: "direct",
  text: "A simple hair cream routine for curly hair",
  sourceUrl: "https://www.facebook.com/ads/library/?id=123456789",
  landingUrl: "https://competitor.example/cream",
  format: "IMAGE",
  media: [],
  active: true,
  relevance:
    "A competing curl cream addresses the same frizz problem and audience.",
};
sources.push({ url: competitorAd.sourceUrl, title: competitorAd.advertiser });
// Two more brands, so fixture research spans the advertisers an analysis requires.
export const rivalAds = [
  {
    id: "223456789",
    advertiser: "Coil Lab",
    text: "Coil Lab curl cream defines waves without crunch",
  },
  {
    id: "323456789",
    advertiser: "Wave House",
    text: "Wave House leave-in cream for curly hair hydration",
  },
] as const;
const rivalSelections = rivalAds.map((ad) => ({
  id: ad.id,
  relationship: "direct" as const,
  relevance: "A competing curl cream sold to the same curly-hair audience.",
  evidenceExcerpt: ad.text,
}));
const ANGLE_FAMILY_BY_ID = {
  ritual: "routine_identity",
  texture: "demonstration",
  simplicity: "problem_agitation",
} as const;
export const proposals = {
  summary: "Three directions for review",
  angles: (["ritual", "texture", "simplicity"] as const).map((id) => ({
    id,
    family: ANGLE_FAMILY_BY_ID[id],
    format: "bold_headline" as const,
    missingBelief: "tried_before" as const,
    title: id,
    audience: "People with curly hair",
    problem: "Frizz",
    message: "A simple routine",
    hook: "Meet your morning routine",
    visualDirection: "Product texture and natural curls",
    rationale: "Observed positioning suggests a routine angle",
    hypothesis: "A routine-led angle may attract qualified clicks",
    signals: [],
    hookOptions: [
      {
        text: "Meet your morning routine",
        score: 5,
        reason: "Specific and in the buyers' words.",
      },
      {
        text: "Discover our product",
        score: 2,
        reason: "Only announces the product.",
      },
    ],
    sourceUrls: [sources[0]!.url, competitorAd.sourceUrl],
  })),
};
export const competitiveAnalysis = {
  summary:
    "The selected competitor ad illustrates a routine-led position in the defined haircare category. Public sources support the category comparison, but they do not establish sales or conversion performance.",
  competitors: [
    {
      advertiser: competitorAd.advertiser,
      relationship: "direct" as const,
      positioning:
        "Competes for people with curly hair by presenting a simple curl care routine.",
      observedAdIds: [competitorAd.id],
      sourceUrls: [competitorAd.sourceUrl],
    },
  ],
  creativePatterns: [
    {
      pattern: "Routine simplicity",
      observation:
        "The observed copy makes a simple routine the primary creative message.",
      adIds: [competitorAd.id],
      sourceUrls: [competitorAd.sourceUrl],
    },
  ],
  performanceSignals: [],
  opportunities: [
    {
      opportunity: "Show product texture during application",
      rationale:
        "The observed competitor copy emphasizes routine simplicity, leaving the product experience visually unexplored in this sample.",
      sourceUrls: [competitorAd.sourceUrl],
    },
  ],
  limitations: [
    "Public commercial ad records do not report competitor conversion or return metrics.",
  ],
};
export const endpoint = {
  id: "exa.web.search",
  method: "POST" as const,
  capability: "web.search",
  kind: "data",
  async: null,
  input: {},
  cost: { usd: 0.007 },
};

/** A fake model and treg that play one full research run: no network, no credits. */
export function fixture(
  options: {
    /** Submitted before briefing the specialist, as a run with buyer voices must. */
    readonly audienceInsights?: unknown;
    /** What the specialist drafts and the lead submits; defaults to `proposals`. */
    readonly angles?: unknown;
  } = {},
) {
  const { audienceInsights, angles = proposals } = options;
  let providerCalls = 0;
  let charged = 0;
  const seen = new Set<string>();
  const transport: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname.startsWith("/catalog/search"))
      return Response.json({ results: [{ endpoint_id: endpoint.id }] });
    if (url.pathname.startsWith("/catalog/endpoints"))
      return Response.json({
        endpoint: {
          ...endpoint,
          id: url.pathname.split("/").at(-1),
          capability: url.pathname.includes("ads")
            ? "meta-ads.library.search"
            : "web.search",
        },
      });
    providerCalls++;
    assert.equal(url.origin, "https://treg.to");
    const headers = new Headers(init?.headers);
    assert.equal(headers.get("X-Treg-Token"), "test-token");
    assert.match(headers.get("X-Treg-Meta")!, /customer=owner/);
    assert.equal(headers.get("X-Treg-Route-Max-Cost"), "0.1");
    const key = headers.get("Idempotency-Key")!;
    const replay = seen.has(key);
    seen.add(key);
    if (!replay) charged += 7000;
    return Response.json(
      {
        results: sources,
        ...(url.pathname.includes("adlibrary")
          ? {
              rows: [competitorAd, ...rivalAds]
                .filter(
                  (_, index) =>
                    url.searchParams.get("pageId") === `${index + 1}`.repeat(3),
                )
                .map((ad) => ({
                  ad_archive_id: ad.id,
                  page_name: ad.advertiser,
                  body: ad.text,
                  is_active: true,
                })),
            }
          : {}),
        secret: "do not retain",
        private: { access_token: "private-token" },
      },
      {
        headers: {
          "X-Treg-Cost-Micro": replay ? "0" : "7000",
          "X-Treg-Original-Cost-Micro": replay ? "7000" : "0",
          "X-Treg-Call-Id": key,
        },
      },
    );
  };
  const call = (name: string, args: unknown, id: string) => ({
    type: "function_call" as const,
    name,
    arguments: JSON.stringify(args),
    call_id: id,
  });
  const steps = [
    call(
      "select_competitor_ads",
      {
        ads: [
          {
            id: competitorAd.id,
            relationship: "direct",
            relevance: competitorAd.relevance,
            evidenceExcerpt: competitorAd.text,
          },
          ...rivalSelections,
        ],
      },
      "select-ads",
    ),
    call("search_web", { query: "crème boucles" }, "web"),
    call(
      "submit_competitive_analysis",
      competitiveAnalysis,
      "competitive-analysis",
    ),
    ...(audienceInsights
      ? [call("submit_audience_insights", audienceInsights, "audience")]
      : []),
    call(
      "consult_creative",
      {
        brief:
          "Develop angles based on the saved product and competitor research",
      },
      "creative",
    ),
    call("submit_angles", angles, "submit"),
  ];
  const respond: AgentRespond = async (request) => {
    if (request.agent === "creator")
      return { output: [], text: JSON.stringify(angles) };
    const competitiveTool = request.tools.find(
      (tool) => tool.name === "submit_competitive_analysis",
    );
    if (competitiveTool)
      assert.doesNotMatch(
        JSON.stringify(competitiveTool.parameters),
        /"format"\s*:\s*"uri"/,
      );
    const previous = request.input.filter(
      (item) => item.type === "function_call",
    ).length;
    return { output: [steps[previous]!], text: "" };
  };
  return {
    treg: new TregClient(transport),
    respond,
    calls: () => providerCalls,
    charged: () => charged,
  };
}
export const meterResearch = async <T>(
  _: number,
  work: () => Promise<T & { costMicro: number; callId: string | null }>,
) => work();
