import assert from "node:assert/strict";
import test from "node:test";
import { AdReferenceError } from "../src/ad-references/ad-references.service";
import { assertHarnessDatabase } from "../src/studio/harness/harness.database";
import type { AgentRespond } from "../src/studio/agent-collaboration";
import { runHarnessEngine } from "../src/studio/harness/harness.engine";
import {
  HARNESS_DURATION_MS,
  HarnessLimitError,
  recordHarnessProgress,
} from "../src/studio/harness/harness.progress";
import {
  initialState,
  validateProposals,
  type HarnessContext,
  type HarnessState,
  type CompetitorAd,
} from "../src/studio/harness/harness.schema";
import {
  TregClient,
  researchDescriptor,
  researchSources,
} from "../src/studio/harness/treg.client";

const context: HarnessContext = {
  brandId: "brand",
  brandName: "Haircare",
  product: {
    id: "product",
    name: "Hair cream",
    description: "A cream for curly hair",
  },
  category: "Curly hair care",
  market: "FR",
  brandBrain: { approvedRules: ["Never promise medical results"] },
  priorResearch: null,
  leadModel: "test",
  creativeModel: "test",
};
const sources = [
  { url: "https://example.com/product", title: "Product" },
  { url: "https://example.com/ads", title: "Ads" },
];
const competitorAd: CompetitorAd = {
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
const rivalAds = [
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
const proposals = {
  summary: "Three directions for review",
  angles: (["ritual", "texture", "simplicity"] as const).map((id) => ({
    id,
    family: ANGLE_FAMILY_BY_ID[id],
    title: id,
    audience: "People with curly hair",
    problem: "Frizz",
    message: "A simple routine",
    hook: "Meet your morning routine",
    visualDirection: "Product texture and natural curls",
    rationale: "Observed positioning suggests a routine angle",
    hypothesis: "A routine-led angle may attract qualified clicks",
    sourceUrls: [sources[0]!.url, competitorAd.sourceUrl],
  })),
};
const competitiveAnalysis = {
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
const endpoint = {
  id: "exa.web.search",
  method: "POST" as const,
  capability: "web.search",
  kind: "data",
  async: null,
  input: {},
  cost: { usd: 0.007 },
};

function fixture(prefixInspections = 0) {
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
        ...(url.pathname.includes("meta-ads")
          ? {
              rows: [
                {
                  ad_archive_id: competitorAd.id,
                  page_name: competitorAd.advertiser,
                  body: competitorAd.text,
                  is_active: true,
                },
                ...rivalAds.map((ad) => ({
                  ad_archive_id: ad.id,
                  page_name: ad.advertiser,
                  body: ad.text,
                  is_active: true,
                })),
              ],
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
    ...Array.from({ length: prefixInspections }, (_, i) =>
      call("inspect_tool", { endpoint: `exa.web.search-${i}` }, `inspect-${i}`),
    ),
    call("discover_tools", { query: "web search" }, "discover"),
    call("inspect_tool", { endpoint: endpoint.id }, "inspect-web"),
    call(
      "research",
      {
        endpoint: endpoint.id,
        queryJson: "{}",
        bodyJson: '{"query":"hair cream competitors"}',
      },
      "web",
    ),
    call(
      "inspect_tool",
      { endpoint: "crawl4ai.meta-ads.library.search" },
      "inspect-ads",
    ),
    call(
      "research",
      {
        endpoint: "crawl4ai.meta-ads.library.search",
        queryJson: "{}",
        bodyJson: '{"query":"hair cream"}',
      },
      "ads",
    ),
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
    call(
      "submit_competitive_analysis",
      competitiveAnalysis,
      "competitive-analysis",
    ),
    call(
      "consult_creative",
      {
        brief:
          "Develop angles based on the saved product and competitor research",
      },
      "creative",
    ),
    call("submit_angles", proposals, "submit"),
  ];
  const respond: AgentRespond = async (request) => {
    if (request.agent === "creator")
      return { output: [], text: JSON.stringify(proposals) };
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
const meterResearch = async <T>(
  _: number,
  work: () => Promise<T & { costMicro: number; callId: string | null }>,
) => work();

test("development harnesses refuse missing or remote local-database overrides", () => {
  assert.throws(
    () =>
      assertHarnessDatabase({
        NODE_ENV: "development",
        DATABASE_URL: "postgres://remote.example/prod",
      }),
    /Remote fallback/,
  );
  assert.throws(
    () =>
      assertHarnessDatabase({
        NODE_ENV: "development",
        LOCAL_DATABASE_URL: "postgres://remote.example/prod",
      }),
    /Remote fallback/,
  );
  assert.doesNotThrow(() =>
    assertHarnessDatabase({
      NODE_ENV: "development",
      LOCAL_DATABASE_URL:
        "postgres://postgres:password@127.0.0.1:5432/postgres",
    }),
  );
});

test("hosted harnesses run on DATABASE_URL", () => {
  assert.doesNotThrow(() =>
    assertHarnessDatabase({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://db.example/prod",
    }),
  );
  assert.doesNotThrow(() =>
    assertHarnessDatabase({
      RENDER: "true",
      DATABASE_URL: "postgres://db.example/prod",
    }),
  );
  assert.throws(
    () => assertHarnessDatabase({ NODE_ENV: "production" }),
    /requires DATABASE_URL/,
  );
});

test("the autonomous loop researches, delegates, validates citations and checkpoints proposals", async () => {
  process.env.TREG_TOKEN = "test-token";
  const f = fixture();
  const state = initialState();
  let checkpoints = 0;
  await runHarnessEngine({
    ...f,
    runId: "run",
    userId: "owner",
    objective: "Launch our hair cream in France",
    context,
    budgetMicro: 250000,
    state,
    active: async () => {},
    save: async () => {
      checkpoints++;
    },
    meterResearch,
  });
  assert.deepEqual(state.proposals, proposals);
  assert.equal(f.calls(), 2);
  assert.equal(state.spentMicro, 14000);
  assert.ok(checkpoints > 15);
  assert.equal(state.creativeConsulted, true);
  assert.equal(state.adResearchAttempted, true);
  assert.ok(!JSON.stringify(state).includes("private-token"));
});

test("research keeps making progress past 20 turns and delivers proposals", async () => {
  process.env.TREG_TOKEN = "test-token";
  const f = fixture(24);
  const state = initialState();
  await runHarnessEngine({
    ...f,
    runId: "long-run",
    userId: "owner",
    objective: "Launch our hair cream",
    context,
    budgetMicro: 250000,
    state,
    active: async () => {},
    save: async () => {},
    meterResearch,
  });
  assert.ok(state.round > 20);
  assert.deepEqual(state.proposals, proposals);
  assert.equal(state.stalledRounds, 0);
  assert.equal(f.charged(), 14000);
});

for (const mode of ["repeated-results", "failed-tools", "no-tools"] as const) {
  test(`research warns and checkpoints before pausing on ${mode}`, async () => {
    process.env.TREG_TOKEN = "test-token";
    const state = initialState();
    let saved = structuredClone(state);
    let calls = 0;
    let warned = false;
    await assert.rejects(
      runHarnessEngine({
        ...fixture(),
        runId: "stalled-run",
        userId: "owner",
        objective: "Launch our hair cream",
        context,
        budgetMicro: 250000,
        state,
        active: async () => {},
        save: async (checkpoint) => {
          saved = structuredClone(checkpoint);
        },
        meterResearch,
        respond: async (request) => {
          calls++;
          assert.ok(calls < 10, "the agent must not keep looping");
          warned ||= request.system.includes("Change the query or provider");
          return {
            text: "",
            output:
              mode === "no-tools"
                ? []
                : [
                    {
                      type: "function_call",
                      call_id: `repeat-${calls}`,
                      name:
                        mode === "failed-tools"
                          ? "submit_angles"
                          : "inspect_tool",
                      arguments: JSON.stringify(
                        mode === "failed-tools"
                          ? proposals
                          : { endpoint: endpoint.id },
                      ),
                    },
                  ],
          };
        },
      }),
      (error: unknown) =>
        error instanceof HarnessLimitError &&
        /stopped making progress/.test(error.message),
    );
    assert.ok(warned);
    assert.equal(saved.stalledRounds, 5);
    assert.equal(saved.pending.length, 0);
    assert.equal(saved.proposals, undefined);
    assert.equal(calls, mode === "repeated-results" ? 6 : 5);
  });
}

test("receipt metadata and alternating old results do not count as progress; new evidence does", () => {
  const state = initialState();
  state.results.first = JSON.stringify({
    data: { title: "A", text: "Evidence A" },
    callId: "first",
    costMicro: 10,
  });
  state.results.second = JSON.stringify({
    data: { text: "Evidence B", title: "B" },
  });
  state.stalledRounds = 3;
  state.pending = [
    {
      type: "function_call",
      name: "research",
      arguments: "{}",
      call_id: "current",
    },
  ];
  state.results.current = JSON.stringify({
    data: { text: "Evidence A", title: "A" },
    callId: "new-call",
    costMicro: 20,
    budgetCostMicro: 20,
    request: { query: "changed" },
  });
  recordHarnessProgress(state);
  assert.equal(state.stalledRounds, 4);
  state.results.current = JSON.stringify({
    data: { text: "New evidence at the same source", title: "A" },
  });
  recordHarnessProgress(state);
  assert.equal(state.stalledRounds, 0);
});

test("the deadline survives worker retries and explicit resume keeps evidence and spend", async () => {
  process.env.TREG_TOKEN = "test-token";
  const f = fixture();
  const state = initialState();
  state.round = 37;
  state.executionStartedAt = Date.now() - HARNESS_DURATION_MS;
  state.stalledRounds = 4;
  state.spentMicro = 7000;
  state.results.saved = JSON.stringify({
    data: { text: "Previously saved evidence" },
  });
  const options = {
    ...f,
    runId: "expired-run",
    userId: "owner",
    objective: "Launch our hair cream",
    context,
    budgetMicro: 250000,
    state,
    active: async () => {},
    save: async () => {},
    meterResearch,
  };
  for (let retry = 0; retry < 2; retry++)
    await assert.rejects(
      runHarnessEngine(options),
      (error: unknown) =>
        error instanceof HarnessLimitError && /25-minute/.test(error.message),
    );
  assert.equal(f.calls(), 0);
  // The existing resume action resets the round counter, preserving the checkpoint.
  state.round = 0;
  await runHarnessEngine(options);
  assert.deepEqual(state.proposals, proposals);
  assert.equal(state.spentMicro, 21000);
  assert.match(state.results.saved!, /Previously saved evidence/);
});

test("exhausted research budgets cannot incur new provider charges during continued reasoning", async () => {
  const state = initialState();
  state.spentMicro = 250000;
  state.inspected[endpoint.id] = endpoint;
  let calls = 0;
  await assert.rejects(
    runHarnessEngine({
      ...fixture(),
      runId: "budget-run",
      userId: "owner",
      objective: "Launch our hair cream",
      context,
      budgetMicro: 250000,
      state,
      active: async () => {},
      save: async () => {},
      meterResearch: async () => {
        assert.fail("an exhausted budget must never reach a paid provider");
      },
      respond: async () => ({
        text: "",
        output: [
          {
            type: "function_call",
            call_id: `budget-${++calls}`,
            name: "research",
            arguments: JSON.stringify({
              endpoint: endpoint.id,
              queryJson: "{}",
              bodyJson: "{}",
            }),
          },
        ],
      }),
    }),
    HarnessLimitError,
  );
  assert.equal(calls, 5);
  assert.equal(state.spentMicro, 250000);
  assert.match(state.results["budget-1"]!, /budget is exhausted/);
});

test("a crash after a paid tool call resumes from the saved call ID without paying twice", async () => {
  process.env.TREG_TOKEN = "test-token";
  const f = fixture();
  let saved: HarnessState = initialState();
  let crashed = false;
  await assert.rejects(
    runHarnessEngine({
      ...f,
      runId: "run",
      userId: "owner",
      objective: "Launch our hair cream",
      context,
      budgetMicro: 250000,
      state: initialState(),
      active: async () => {},
      meterResearch,
      save: async (state) => {
        if (!crashed && state.results.web) {
          crashed = true;
          throw new Error("worker crashed before checkpoint commit");
        }
        saved = structuredClone(state);
      },
    }),
    /worker crashed/,
  );
  assert.equal(saved.pending.at(0)?.type, "function_call");
  await runHarnessEngine({
    ...f,
    runId: "run",
    userId: "owner",
    objective: "Launch our hair cream",
    context,
    budgetMicro: 250000,
    state: saved,
    active: async () => {},
    meterResearch,
    save: async () => {},
  });
  assert.equal(f.calls(), 3);
  assert.equal(f.charged(), 14000);
  assert.equal(saved.spentMicro, 14000);
  assert.deepEqual(saved.proposals, proposals);
});

test("research access rejects write capabilities, unsafe endpoints and invented citations", async () => {
  assert.throws(
    () => researchDescriptor({ ...endpoint, capability: "ads.publish" }),
    /outside/,
  );
  assert.throws(() =>
    researchDescriptor({ ...endpoint, id: "../tools/stripe" }),
  );
  assert.throws(() => researchDescriptor({ ...endpoint, method: "DELETE" }));
  assert.throws(
    () =>
      validateProposals(
        {
          ...proposals,
          angles: proposals.angles.map((angle) => ({
            ...angle,
            sourceUrls: ["https://invented.example/"],
          })),
        },
        sources,
      ),
    /only source URLs/,
  );
  assert.deepEqual(
    researchSources({
      url: "http://127.0.0.1/private",
      links: [{ url: sources[0]!.url }],
    }),
    [sources[0] && { url: sources[0]!.url, title: sources[0]!.url }],
  );
});

test("research requests cannot forward credentials or scrape a local URL", async () => {
  process.env.TREG_TOKEN = "test-token";
  let calls = 0;
  const client = new TregClient(async () => {
    calls++;
    return Response.json({});
  });
  const options = {
    endpoint: researchDescriptor(endpoint),
    query: {},
    runId: "run",
    callId: "call",
    userId: "owner",
    brandId: "brand",
    ceilingMicro: 10000,
  };
  await assert.rejects(
    client.execute({ ...options, body: { api_key: "not-allowed" } }),
    /credentials/,
  );
  await assert.rejects(
    client.execute({ ...options, body: { url: "http://localhost/private" } }),
    /Local URLs/,
  );
  assert.equal(calls, 0);
});

test("a stopped run makes no further model or research calls", async () => {
  const f = fixture();
  let modelCalls = 0;
  await assert.rejects(
    runHarnessEngine({
      ...f,
      respond: async (...args) => {
        modelCalls++;
        return f.respond(...args);
      },
      runId: "run",
      userId: "owner",
      objective: "Launch our hair cream",
      context,
      budgetMicro: 250000,
      state: initialState(),
      active: async () => {
        throw new Error("stopped");
      },
      save: async () => {},
      meterResearch,
    }),
    /stopped/,
  );
  assert.equal(modelCalls, 0);
  assert.equal(f.calls(), 0);
});

test("an oversized saved run resumes with its evidence and briefs the specialist without repeating research", async () => {
  const state = initialState();
  state.input = [
    { role: "user", content: "Old catalogue metadata ".repeat(5000) },
  ];
  const receipt = JSON.stringify({
    data: { text: "Saved product evidence ".repeat(1000) },
    sources,
    costMicro: 5000,
  });
  state.results.savedResearch = receipt;
  state.researchCalls = 2;
  state.adResearchAttempted = true;
  state.competitorAds = [competitorAd];
  state.competitiveAnalysis = competitiveAnalysis;
  state.sources = sources;
  state.spentMicro = 5000;
  state.round = 17;
  let leadCalls = 0;
  let specialistCalls = 0;
  const respond: AgentRespond = async (request) => {
    if (request.agent === "creator") {
      specialistCalls++;
      const brief = JSON.parse(
        String((request.input[0] as { content: string }).content),
      );
      assert.equal(brief.research[0].callId, "savedResearch");
      assert.ok(brief.research[0].result.includes("Saved product evidence"));
      return { output: [], text: JSON.stringify(proposals) };
    }
    assert.ok(JSON.stringify(request.input).length < 20000);
    const submissionTool = request.tools.find(
      (tool) => tool.name === "submit_angles",
    )!;
    const parameters = submissionTool.parameters as {
      properties: {
        angles: {
          items: { properties: { sourceUrls: { items: { enum: string[] } } } };
        };
      };
    };
    assert.deepEqual(
      parameters.properties.angles.items.properties.sourceUrls.items.enum,
      sources.map((source) => source.url),
    );
    leadCalls++;
    return {
      text: "",
      output: [
        {
          type: "function_call",
          call_id: `continue-${leadCalls}`,
          name: leadCalls === 1 ? "consult_creative" : "submit_angles",
          arguments: JSON.stringify(
            leadCalls === 1
              ? { brief: "Use the saved research to develop product angles" }
              : proposals,
          ),
        },
      ],
    };
  };
  await runHarnessEngine({
    runId: "saved-run",
    userId: "owner",
    objective: "Sell meal packs",
    context,
    budgetMicro: 250000,
    state,
    respond,
    treg: new TregClient(async () => {
      throw new Error("Research should not be repeated");
    }),
    active: async () => {},
    save: async () => {},
    meterResearch,
  });
  assert.equal(leadCalls, 2);
  assert.equal(specialistCalls, 1);
  assert.equal(state.spentMicro, 5000);
  assert.equal(state.results.savedResearch, receipt);
  assert.deepEqual(state.proposals, proposals);
});

test("an ad attempt without observed competitor ads cannot brief or submit a strategy", async () => {
  const state = initialState();
  state.sources = sources;
  state.researchCalls = 2;
  state.adResearchAttempted = true;
  state.creativeConsulted = true;
  let specialistCalls = 0;
  let step = 0;
  await assert.rejects(
    runHarnessEngine({
      runId: "run",
      userId: "owner",
      objective: "Sell hair cream",
      context,
      state,
      budgetMicro: 250000,
      treg: new TregClient(),
      meterResearch,
      save: async () => {},
      active: async () => {
        if (state.results["missing-2"]) throw new Error("finished checks");
      },
      respond: async (request) => {
        if (request.agent === "creator") {
          specialistCalls++;
          throw new Error("must not run");
        }
        step++;
        return {
          text: "",
          output: [
            {
              type: "function_call",
              call_id: `missing-${step}`,
              name: step === 1 ? "consult_creative" : "submit_angles",
              arguments: JSON.stringify(
                step === 1
                  ? { brief: "Use product sources to create our angles" }
                  : proposals,
              ),
            },
          ],
        };
      },
    }),
    /finished checks/,
  );
  assert.equal(specialistCalls, 0);
  assert.equal(state.proposals, undefined);
  assert.match(state.results["missing-1"]!, /Research incomplete/);
  assert.match(state.results["missing-2"]!, /Complete research/);
});

test("the existing Meta integration supplies ads directly without a Treg research charge", async () => {
  const state = initialState();
  state.sources = sources;
  state.researchCalls = 1;
  // Competitor discovery already ran; this native search completes the required coverage.
  state.webResearchCalls = 1;
  state.adSearchQueries = ["coil lab", "wave house"];
  const steps = [
    [
      "search_competitor_ads",
      { query: "Curl competitor", country: "US", mediaType: "ALL" },
    ],
    [
      "select_competitor_ads",
      {
        ads: [
          {
            id: competitorAd.id,
            relationship: "direct",
            relevance: competitorAd.relevance,
            evidenceExcerpt: competitorAd.text,
          },
        ],
      },
    ],
    ["submit_competitive_analysis", competitiveAnalysis],
    [
      "consult_creative",
      { brief: "Build distinct angles using these verified competitor ads" },
    ],
    ["submit_angles", proposals],
  ] as const;
  let step = 0;
  let creatorRanking: unknown;
  await runHarnessEngine({
    runId: "run",
    userId: "owner",
    objective: "Sell hair cream",
    context: { ...context, platforms: ["facebook"] },
    state,
    budgetMicro: 250000,
    treg: new TregClient(),
    meterResearch: async () => {
      throw new Error("Meta API must not incur a Treg charge");
    },
    save: async () => {},
    active: async () => {},
    searchAds: async (input) => {
      assert.equal(input.country, "FR");
      assert.deepEqual(input.publisherPlatforms, ["FACEBOOK"]);
      return {
        cursor: null,
        items: [
          {
            ...competitorAd,
            imageUrl: null,
            videoUrl: null,
            active: true,
            euReach: 100000,
            platforms: ["FACEBOOK"],
          },
        ],
      };
    },
    respond: async (request) => {
      if (request.agent === "creator") {
        creatorRanking = JSON.parse(
          String((request.input[0] as { content: string }).content),
        ).adRanking;
        return { output: [], text: JSON.stringify(proposals) };
      }
      const [name, args] = steps[step++]!;
      return {
        text: "",
        output: [
          {
            type: "function_call",
            call_id: `native-${step}`,
            name,
            arguments: JSON.stringify(args),
          },
        ],
      };
    },
  });
  assert.equal(state.competitorAds?.[0]?.id, competitorAd.id);
  assert.equal(
    state.competitiveAnalysis?.competitors[0]?.advertiser,
    competitorAd.advertiser,
  );
  assert.equal(state.adRanking?.ads[0]?.signal.basis, "eu_reach");
  assert.deepEqual(creatorRanking, state.adRanking);
  // Published EU reach counts as partial performance evidence, below published metrics.
  assert.equal(state.competitiveCoverage?.dimensions.performanceEvidence, 12);
  assert.equal(state.spentMicro, 0);
  assert.deepEqual(state.proposals, proposals);
});

test("native Meta rejection removes its search tool from later agent turns", async () => {
  const state = initialState();
  let turn = 0;
  await assert.rejects(
    runHarnessEngine({
      runId: "run",
      userId: "owner",
      objective: "Sell hair cream",
      context,
      state,
      budgetMicro: 250000,
      treg: new TregClient(),
      meterResearch: async () => {
        throw new Error("Research should continue through the Treg fallback");
      },
      save: async () => {},
      active: async () => {},
      searchAds: async () => {
        throw new AdReferenceError(
          503,
          "The Meta Ad Library token was rejected (OAuth code 190).",
        );
      },
      respond: async (request) => {
        turn++;
        if (turn === 1) {
          assert.ok(
            request.tools.some((tool) => tool.name === "search_competitor_ads"),
          );
          return {
            text: "",
            output: [
              {
                type: "function_call",
                call_id: "native-meta-search",
                name: "search_competitor_ads",
                arguments: JSON.stringify({
                  query: "Curl competitor",
                  country: "FR",
                  mediaType: "ALL",
                }),
              },
            ],
          };
        }
        assert.ok(
          !request.tools.some((tool) => tool.name === "search_competitor_ads"),
        );
        throw new Error("stop after checking fallback tools");
      },
    }),
    /stop after checking fallback tools/,
  );
  assert.equal(turn, 2);
  assert.match(state.nativeAdsError ?? "", /OAuth code 190/);
});

test("a malformed native Meta query does not disable the search tool", async () => {
  const state = initialState();
  let turn = 0;
  await assert.rejects(
    runHarnessEngine({
      runId: "malformed-native-query",
      userId: "owner",
      objective: "Sell hair cream",
      context,
      state,
      budgetMicro: 250000,
      treg: new TregClient(),
      meterResearch: async () => {
        throw new Error("Treg should not be called in this test");
      },
      // A configured Meta connection; schema validation rejects the query before any call.
      searchAds: async () => {
        throw new Error("A malformed query must not reach Meta");
      },
      save: async () => {},
      active: async () => {},
      respond: async (request) => {
        if (++turn === 1)
          return {
            text: "",
            output: [
              {
                type: "function_call",
                call_id: "invalid-native-search",
                name: "search_competitor_ads",
                arguments: JSON.stringify({
                  query: "Curl competitor",
                  country: "FR",
                  mediaType: "IMAGE_ONLY",
                }),
              },
            ],
          };
        assert.ok(
          request.tools.some((tool) => tool.name === "search_competitor_ads"),
        );
        throw new Error(
          "stop after checking the native tool remains available",
        );
      },
    }),
    /stop after checking the native tool remains available/,
  );
  assert.equal(state.nativeAdsError, undefined);
  assert.match(state.results["invalid-native-search"]!, /mediaType/);
});

test("observed ads force the next turn to select ads before further research", async () => {
  process.env.TREG_TOKEN = "test-token";
  const state = initialState();
  state.inspected["crawl4ai.meta-ads.library.search"] = {
    ...endpoint,
    id: "crawl4ai.meta-ads.library.search",
    capability: "meta-ads.library.search",
  };
  let turn = 0;

  await assert.rejects(
    runHarnessEngine({
      ...fixture(),
      runId: "select-before-search",
      userId: "owner",
      objective: "Launch our hair cream",
      context,
      budgetMicro: 250000,
      state,
      active: async () => {},
      save: async () => {},
      meterResearch,
      respond: async (request) => {
        turn++;
        if (turn === 1)
          return {
            text: "",
            output: [
              {
                type: "function_call",
                call_id: "observed-ads",
                name: "research",
                arguments: JSON.stringify({
                  endpoint: "crawl4ai.meta-ads.library.search",
                  queryJson: "{}",
                  bodyJson: JSON.stringify({ query: "hair cream" }),
                }),
              },
            ],
          };

        assert.deepEqual(
          request.tools.map((tool) => tool.name),
          ["select_competitor_ads"],
        );
        assert.match(request.system, /required handoff/);
        throw new Error("stop after checking the selection handoff");
      },
    }),
    /stop after checking the selection handoff/,
  );
  assert.equal(turn, 2);
});

test("ads without product-category evidence cannot be selected as competitors", async () => {
  const state = initialState();
  const greensContext = {
    ...context,
    product: {
      id: "greens",
      name: "Daily Greens",
      description: "A powdered greens blend for everyday nutrition.",
    },
  };
  const unrelatedAd = {
    ...competitorAd,
    id: "987654321",
    advertiser: "Nutripure",
    relationship: undefined,
    text: "New Hydrapure electrolyte hydration tablets.",
    landingUrl: "https://nutripure.fr/hydrapure-electrolytes",
    sourceUrl: "https://www.facebook.com/ads/library/?id=987654321",
  };
  state.competitorAds = [unrelatedAd];
  state.results.research = JSON.stringify({ ads: [unrelatedAd] });
  let turn = 0;

  await assert.rejects(
    runHarnessEngine({
      ...fixture(),
      runId: "reject-unrelated-category-ad",
      userId: "owner",
      objective: "Launch our greens powder",
      context: greensContext,
      budgetMicro: 250000,
      state,
      active: async () => {},
      save: async () => {},
      meterResearch,
      respond: async () => {
        if (++turn === 1)
          return {
            text: "",
            output: [
              {
                type: "function_call",
                call_id: "select-unrelated-ad",
                name: "select_competitor_ads",
                arguments: JSON.stringify({
                  ads: [
                    {
                      id: unrelatedAd.id,
                      relationship: "adjacent",
                      relevance:
                        "Nutripure is a competitor in the general wellness category.",
                      evidenceExcerpt: unrelatedAd.text,
                    },
                  ],
                }),
              },
            ],
          };
        throw new Error("stop after the rejected selection");
      },
    }),
    /stop after the rejected selection/,
  );

  assert.match(state.results["select-unrelated-ad"]!, /relationship/);
  assert.deepEqual(state.competitorAds, []);
});

test("Meta ad-library research is capped so repeated searches cannot hold a run", async () => {
  process.env.TREG_TOKEN = "test-token";
  const f = fixture();
  const state = initialState();
  state.inspected["crawl4ai.meta-ads.library.search"] = {
    ...endpoint,
    id: "crawl4ai.meta-ads.library.search",
    capability: "meta-ads.library.search",
  };
  let turn = 0;

  await assert.rejects(
    runHarnessEngine({
      ...f,
      runId: "bounded-meta-research",
      userId: "owner",
      objective: "Launch our hair cream",
      context,
      budgetMicro: 250000,
      state,
      active: async () => {},
      save: async () => {},
      meterResearch,
      respond: async () => ({
        text: "",
        output: [
          {
            type: "function_call",
            call_id: `meta-search-${++turn}`,
            name: "research",
            arguments: JSON.stringify({
              endpoint: "crawl4ai.meta-ads.library.search",
              queryJson: "{}",
              bodyJson: JSON.stringify({ query: `competitor ${turn}` }),
            }),
          },
        ],
      }),
    }),
    (error: unknown) =>
      error instanceof HarnessLimitError &&
      /stopped making progress/.test(error.message),
  );

  assert.equal(f.calls(), 5);
  assert.equal(state.metaAdsResearchCalls, 5);
  assert.match(state.results[`meta-search-6`]!, /search limit \(5 per run\)/);
});

test("a provider limit does not block another provider in a saved run", async () => {
  process.env.TREG_TOKEN = "test-token";
  const f = fixture();
  const state = initialState();
  const scrapeCreators = "scrapecreators.x.v1-facebook-adlibrary-search-ads";
  for (let attempt = 1; attempt <= 3; attempt++) {
    state.results[`scrape-${attempt}`] = JSON.stringify({
      request: { endpoint: scrapeCreators },
      ads: [],
    });
  }
  state.competitorAds = [competitorAd];
  state.inspected["crawl4ai.meta-ads.library.search"] = {
    ...endpoint,
    id: "crawl4ai.meta-ads.library.search",
    capability: "meta-ads.library.search",
  };
  let turn = 0;

  await assert.rejects(
    runHarnessEngine({
      ...f,
      runId: "provider-limit-fallback",
      userId: "owner",
      objective: "Launch our hair cream",
      context,
      budgetMicro: 250000,
      state,
      active: async () => {},
      save: async () => {},
      meterResearch,
      respond: async (request) => {
        if (++turn === 1) {
          assert.ok(
            request.tools.some((tool) => tool.name === "research"),
            "saved competitor evidence should allow the agent to research with another provider",
          );
          return {
            text: "",
            output: [
              {
                type: "function_call",
                call_id: "alternate-provider-search",
                name: "research",
                arguments: JSON.stringify({
                  endpoint: "crawl4ai.meta-ads.library.search",
                  queryJson: "{}",
                  bodyJson: JSON.stringify({ query: "hair cream" }),
                }),
              },
            ],
          };
        }
        throw new Error("stop after alternate provider call");
      },
    }),
    /stop after alternate provider call/,
  );

  assert.equal(
    JSON.parse(state.results["alternate-provider-search"]!).request.endpoint,
    "crawl4ai.meta-ads.library.search",
  );
  assert.equal(
    state.metaAdsResearchCallsByProvider?.["crawl4ai.meta-ads.library.search"],
    1,
  );
});

test("competitive review keeps the analysis and drops performance values missing from their cited excerpt", async () => {
  const state = initialState();
  state.sources = sources;
  state.competitorAds = [competitorAd];
  state.webResearchCalls = 1;
  state.adSearchQueries = ["curl cream", "coil lab", "wave house"];
  state.results.provider = JSON.stringify({
    sourceUrl: competitorAd.sourceUrl,
    excerpt: "Top ads are in the 20% CTR range",
  });
  await assert.rejects(
    runHarnessEngine({
      runId: "metric-check",
      userId: "owner",
      objective: "Sell hair cream",
      context,
      state,
      budgetMicro: 250000,
      treg: new TregClient(),
      meterResearch: async () => {
        throw new Error("Research is already saved");
      },
      save: async () => {},
      active: async () => {
        if (state.results["unverified-metric"])
          throw new Error("stop after rejected report");
      },
      respond: async () => ({
        text: "",
        output: [
          {
            type: "function_call",
            call_id: "unverified-metric",
            name: "submit_competitive_analysis",
            arguments: JSON.stringify({
              ...competitiveAnalysis,
              performanceSignals: [
                {
                  platform: "TikTok",
                  metric: "CTR",
                  value: "99%",
                  evidenceExcerpt: "Top ads are in the 20% CTR range",
                  sourceUrl: competitorAd.sourceUrl,
                  qualification:
                    "This is a public platform performance benchmark, not the competitor account result.",
                },
              ],
            }),
          },
        ],
      }),
    }),
    /stop after rejected report/,
  );
  const result = JSON.parse(state.results["unverified-metric"]!);
  assert.equal(result.error, undefined);
  assert.deepEqual(result.skippedPerformanceSignals, [
    {
      metric: "CTR",
      value: "99%",
      reason: "The value does not appear in its evidence excerpt.",
    },
  ]);
  assert.deepEqual(state.competitiveAnalysis?.performanceSignals, []);
  assert.equal(state.competitiveAnalysis?.summary, competitiveAnalysis.summary);
});
