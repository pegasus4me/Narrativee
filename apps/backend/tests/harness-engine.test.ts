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
  markets: ["FR"],
  brandBrain: { approvedRules: ["Never promise medical results"] },
  priorResearch: null,
  leadModel: "test",
  creativeModel: "test",
};
// Saved in Brand Brain: the run reads each page's ads, it never looks for competitors.
const competitorContext: HarnessContext = {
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

function fixture() {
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
    context: competitorContext,
    budgetMicro: 250000,
    state,
    active: async () => {},
    save: async () => {
      checkpoints++;
    },
    meterResearch,
  });
  assert.deepEqual(state.proposals, proposals);
  // One read per saved competitor page, then one web search.
  assert.equal(f.calls(), 4);
  assert.equal(state.spentMicro, 28000);
  assert.deepEqual(
    state.competitorAds?.map(({ advertiser }) => advertiser),
    ["Curl competitor", "Coil Lab", "Wave House"],
  );
  assert.ok(checkpoints > 15);
  assert.equal(state.creativeConsulted, true);
  assert.equal(state.adResearchAttempted, true);
  assert.ok(!JSON.stringify(state).includes("private-token"));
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
                          : "select_competitor_ads",
                      arguments: JSON.stringify(
                        mode === "failed-tools" ? proposals : { ads: [] },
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
    context: competitorContext,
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
  assert.equal(state.spentMicro, 35000);
  assert.match(state.results.saved!, /Previously saved evidence/);
});

test("an exhausted research budget stops the run before any competitor page is read", async () => {
  const state = initialState();
  state.spentMicro = 250000;
  await assert.rejects(
    runHarnessEngine({
      ...fixture(),
      runId: "budget-run",
      userId: "owner",
      objective: "Launch our hair cream",
      context: competitorContext,
      budgetMicro: 250000,
      state,
      active: async () => {},
      save: async () => {},
      meterResearch: async () => {
        assert.fail("an exhausted budget must never reach a paid provider");
      },
      respond: async () => assert.fail("the agent must not run without ads"),
    }),
    (error: unknown) =>
      error instanceof HarnessLimitError &&
      /could not be read \(The research tool budget is exhausted/.test(
        error.message,
      ),
  );
  assert.equal(state.spentMicro, 250000);
  // Cleared, so a resume with more budget reads the pages again.
  assert.deepEqual(state.results, {});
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
      context: competitorContext,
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
    context: competitorContext,
    budgetMicro: 250000,
    state: saved,
    active: async () => {},
    meterResearch,
    save: async () => {},
  });
  // The web search is replayed under its saved call ID; pages already read are not re-read.
  assert.equal(f.calls(), 5);
  assert.equal(f.charged(), 28000);
  assert.equal(saved.spentMicro, 28000);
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

test("an oversized saved run resumes and briefs the specialist with only its best-ranked ads, without repeating research", async () => {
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
  // Forty long ads overflowed the specialist's input when all were sent in full.
  state.competitorAds = [
    competitorAd,
    ...Array.from({ length: 39 }, (_, index) => ({
      ...competitorAd,
      id: `9${index}`,
      text: "Long competitor copy ".repeat(200),
    })),
  ];
  state.competitiveAnalysis = competitiveAnalysis;
  state.sources = sources;
  state.spentMicro = 5000;
  state.round = 17;
  let leadCalls = 0;
  let specialistCalls = 0;
  const respond: AgentRespond = async (request) => {
    if (request.agent === "creator") {
      specialistCalls++;
      const content = String((request.input[0] as { content: string }).content);
      const brief = JSON.parse(content);
      assert.equal(brief.competitorAds.length, 12);
      assert.equal(brief.selectedAdCount, 40);
      assert.ok(brief.competitorAds.every(({ text }: { text: string }) => text.length <= 500));
      assert.equal(brief.context.priorResearch, undefined);
      assert.ok(content.length < 20000);
      return { output: [], text: JSON.stringify(proposals) };
    }
    // Condensed, forty ads stay under the engine's 60k-character condensing threshold.
    assert.ok(JSON.stringify(request.input).length < 60000);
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

test("saved competitors' ads are read first and the agent must give verdicts before anything else", async () => {
  process.env.TREG_TOKEN = "test-token";
  const f = fixture();
  const state = initialState();
  let turn = 0;
  await assert.rejects(
    runHarnessEngine({
      ...f,
      runId: "select-first",
      userId: "owner",
      objective: "Launch our hair cream",
      context: {
        ...competitorContext,
        competitors: [
          ...competitorContext.competitors!,
          { name: "No Page Co", type: "substitute", domain: null, metaPageId: null },
        ],
      },
      budgetMicro: 250000,
      state,
      active: async () => {},
      save: async () => {},
      meterResearch,
      respond: async (request) => {
        turn++;
        assert.deepEqual(
          request.tools.map((tool) => tool.name),
          ["select_competitor_ads"],
        );
        assert.match(request.system, /required handoff/);
        const savedAds = JSON.stringify(request.input.at(-1));
        assert.match(savedAds, /Current Meta image ads of the saved competitors/);
        for (const id of [competitorAd.id, ...rivalAds.map((ad) => ad.id)])
          assert.ok(savedAds.includes(id));
        assert.match(savedAds, /No Page Co/);
        throw new Error("stop after checking the selection handoff");
      },
    }),
    /stop after checking the selection handoff/,
  );
  assert.equal(turn, 1);
  assert.equal(f.calls(), 3);
});

test("a run whose saved competitors have no live ads stops and says so", async () => {
  process.env.TREG_TOKEN = "test-token";
  const f = fixture();
  const state = initialState();
  await assert.rejects(
    runHarnessEngine({
      ...f,
      runId: "no-ads",
      userId: "owner",
      objective: "Launch our hair cream",
      context: {
        ...context,
        competitors: [
          { name: "Quiet Brand", type: "direct", domain: null, metaPageId: "999" },
        ],
      },
      budgetMicro: 250000,
      state,
      active: async () => {},
      save: async () => {},
      meterResearch,
      respond: async () => assert.fail("the agent must not run without ads"),
    }),
    (error: unknown) =>
      error instanceof HarnessLimitError &&
      /None of your saved competitors/.test(error.message),
  );
  assert.deepEqual(state.results, {});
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

test("competitive review keeps the analysis and drops performance values missing from their cited excerpt", async () => {
  const state = initialState();
  state.sources = sources;
  state.competitorAds = [competitorAd];
  state.webResearchCalls = 1;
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

function toolCall(callId: string, name: string, args: unknown) {
  return {
    text: "",
    output: [
      {
        type: "function_call" as const,
        call_id: callId,
        name,
        arguments: JSON.stringify(args),
      },
    ],
  };
}

function metaAd(id: string, advertiser: string, format: "IMAGE" | "VIDEO") {
  return {
    id,
    advertiser,
    text: `${advertiser} curl cream for defined curls`,
    sourceUrl: `https://www.facebook.com/ads/library/?id=${id}`,
    imageUrl: format === "IMAGE" ? `https://scontent.fbcdn.net/${id}.jpg` : null,
    videoUrl: format === "VIDEO" ? `https://video.fbcdn.net/${id}.mp4` : null,
    active: true,
    euReach: null,
    platforms: ["FACEBOOK"],
  };
}

const engineDefaults = {
  runId: "run",
  userId: "owner",
  objective: "Sell hair cream",
  budgetMicro: 250000,
  maxAdDetailLookups: 0,
  treg: new TregClient(),
  meterResearch: async (): Promise<never> => {
    throw new Error("No paid research in this test");
  },
  save: async () => {},
  active: async () => {},
};

test("each saved page is read by its ID in the campaign country, without videos, within one verdict call", async () => {
  process.env.TREG_TOKEN = "test-token";
  const requests: URLSearchParams[] = [];
  const row = (id: number, pageId: string, format = "IMAGE") => ({
    ad_archive_id: `${pageId}${id}`,
    page_name: `Page ${pageId}`,
    is_active: true,
    snapshot: {
      body: { text: "A curl cream for defined curls" },
      display_format: format,
      images: [`https://scontent.fbcdn.net/${pageId}${id}.jpg`],
    },
  });
  const treg = new TregClient(async (input, init) => {
    const url = new URL(String(input));
    const pageId = url.searchParams.get("pageId")!;
    requests.push(url.searchParams);
    return Response.json(
      {
        results: [
          row(0, pageId, "VIDEO"),
          ...Array.from({ length: 40 }, (_, index) => row(index + 1, pageId)),
        ],
      },
      {
        headers: {
          "X-Treg-Cost-Micro": "1880",
          "X-Treg-Call-Id": new Headers(init?.headers).get("Idempotency-Key")!,
        },
      },
    );
  });
  const state = initialState();
  await assert.rejects(
    runHarnessEngine({
      ...engineDefaults,
      treg,
      meterResearch,
      context: {
        ...context,
        competitors: ["111", "222", "333"].map((metaPageId) => ({
          name: `Page ${metaPageId}`,
          type: "direct" as const,
          domain: null,
          metaPageId,
        })),
      },
      state,
      respond: async () => {
        throw new Error("stop after reading");
      },
    }),
    /stop after reading/,
  );
  assert.deepEqual(
    requests.map((params) => [params.get("pageId"), params.get("country")]),
    [
      ["111", "FR"],
      ["222", "FR"],
      ["333", "FR"],
    ],
  );
  const observed = Object.values(state.results).flatMap(
    (output) => JSON.parse(output).ads,
  );
  // Three competitors share the 60 ads one selection call can judge.
  assert.equal(observed.length, 60);
  assert.ok(observed.every(({ format }) => format === "IMAGE"));
});

test("the creative specialist sees ranked ad images and falls back to copy if an image fails", async () => {
  const state = initialState();
  state.sources = sources;
  state.researchCalls = 2;
  state.competitiveAnalysis = competitiveAnalysis;
  state.competitorAds = [
    { ...competitorAd, id: "701", media: ["https://scontent.fbcdn.net/701.jpg"] },
    {
      ...competitorAd,
      id: "702",
      format: "VIDEO",
      media: ["https://video.fbcdn.net/702.mp4"],
    },
    { ...competitorAd, id: "703", media: ["https://scontent.fbcdn.net/703.jpg"] },
  ];
  state.adRanking = {
    method: [],
    ads: ["703", "701"].map((adId, index) => ({
      rank: index + 1,
      adId,
      advertiser: competitorAd.advertiser,
      sourceUrl: competitorAd.sourceUrl,
      daysRunning: 30,
      variantCount: 1,
      investmentScore: 30,
      signal: { basis: "delivery" as const },
    })),
  };
  const creatorInputs: unknown[][] = [];
  let leadTurn = 0;
  await assert.rejects(
    runHarnessEngine({
      ...engineDefaults,
      context,
      state,
      respond: async (request) => {
        if (request.agent === "creator") {
          creatorInputs.push(request.input);
          if (creatorInputs.length === 1)
            throw new Error("Error while downloading image");
          return { output: [], text: JSON.stringify(proposals) };
        }
        if (++leadTurn === 1)
          return toolCall("consult", "consult_creative", {
            brief: "Build distinct angles from the ranked competitor ads",
          });
        throw new Error("stop after consulting");
      },
    }),
    /stop after consulting/,
  );
  const images = JSON.stringify(creatorInputs[0]![1]);
  // The engine re-ranks on start; images follow that ranking.
  const [first, second] = state
    .adRanking!.ads.map(({ adId }) => adId)
    .filter((adId) => adId !== "702");
  assert.ok(images.indexOf(`${first}.jpg`) < images.indexOf(`${second}.jpg`));
  assert.ok(images.includes("701.jpg") && images.includes("703.jpg"));
  assert.ok(!images.includes("702"));
  assert.equal(creatorInputs[1]!.length, 1);
  assert.ok(state.creativeConsulted);
});


test("a direction from the Studio prompt reaches the lead agent and the creative specialist", async () => {
  process.env.TREG_TOKEN = "test-token";
  const f = fixture();
  const state = initialState();
  const direction = "Focus on the promo ads, not the routine ones";
  let leadSawDirection = false;
  let specialistSawDirection = false;
  await runHarnessEngine({
    ...f,
    runId: "steered",
    userId: "owner",
    objective: "Launch our hair cream",
    context: competitorContext,
    budgetMicro: 250000,
    state,
    active: async () => {},
    save: async () => {},
    meterResearch,
    readSteering: async () => [{ at: "2026-11-05T10:00:00Z", text: direction }],
    respond: async (request) => {
      if (request.agent === "creator")
        specialistSawDirection = JSON.stringify(request.input).includes(direction);
      else leadSawDirection ||= request.system.includes(direction);
      return f.respond(request);
    },
  });
  assert.ok(leadSawDirection);
  assert.ok(specialistSawDirection);
  assert.deepEqual(state.directions, [direction]);
  assert.ok(state.events.some(({ message }) => message.includes(direction)));
  assert.deepEqual(state.proposals, proposals);
});

test("a run whose brand has no competitor with a Meta page stops before the agent searches the web", async () => {
  const state = initialState();
  await assert.rejects(
    runHarnessEngine({
      ...fixture(),
      runId: "no-pages",
      userId: "owner",
      objective: "Launch our hair cream",
      context: {
        ...context,
        competitors: [
          { name: "No Page Co", type: "direct", domain: null, metaPageId: null },
        ],
      },
      budgetMicro: 250000,
      state,
      active: async () => {},
      save: async () => {},
      meterResearch,
      respond: async () => assert.fail("the agent must not run without pages"),
    }),
    (error: unknown) =>
      error instanceof HarnessLimitError &&
      /Add competitors with their Meta page ID/.test(error.message),
  );
});
