import assert from "node:assert/strict";
import test from "node:test";
import type { TimelineEvent } from "../src/Brand/brand-listening/research-timeline";
import { chatTurn, waitingChatProposal } from "../src/strategist/chat-with-strategist";
import { checkCampaign, checkReply, type RawReply } from "../src/strategist/strategist-chat";
import type { ReviewMaterials } from "../src/strategist/strategist-review";
import type { StrategistMessage, StrategistProposal } from "../src/strategist/strategist.types";

const FINDINGS: TimelineEvent[] = [
  { type: "competitor-ads", id: "ads:1", at: "2026-12-02T06:00:00.000Z", competitor: "Open Farm", count: 18, text: "Real fish.", url: "https://www.facebook.com/ads/library/?id=1" },
];
const MATERIALS: ReviewMaterials = {
  brandName: "Sundays",
  customers: null,
  products: [{ id: "p1", name: "Fish Small Bites", description: "Fish" }],
  voice: {},
  findings: FINDINGS,
  campaigns: [],
  openProposals: [],
  strategy: null,
  lastReviewAt: null,
};
const rawProposal = (overrides: Partial<NonNullable<RawReply["proposal"]>> = {}) => ({
  title: "Price per meal vs fresh food",
  productId: "p1",
  angle: "Cheaper per meal than fresh delivery.",
  whyNow: "The team asked for a price test.",
  evidenceIds: [],
  hypothesis: "If we show the price per meal, owners of fresh-fed dogs will switch.",
  winSignal: "More purchases than usual ads.",
  campaign: {
    name: "Price per meal",
    goal: "sales" as const,
    platform: "instagram" as const,
    markets: ["fr", "FR", "Europe"],
    startDate: null,
    endDate: null,
    offer: null,
    discountPercent: null,
  },
  ...overrides,
});
const proposal = (id: string, status: StrategistProposal["status"]): StrategistProposal => ({
  id, status, title: id, productId: null, productName: null, angle: "", whyNow: "",
  hypothesis: "", winSignal: "", evidence: [], campaign: null, campaignId: null, createdAt: "2026-12-03T10:00:00.000Z",
});
const message = (role: "brand" | "strategist", proposalOrNull: StrategistProposal | null = null): StrategistMessage => ({
  id: `${role}-${proposalOrNull?.id ?? "none"}`, role, content: "…", choices: [], proposal: proposalOrNull, createdAt: "2026-12-03T10:00:00.000Z",
});

test("a test the team asked for needs no finding, but only real findings and products are kept", () => {
  const reply = checkReply(
    { message: " Here is a price test. ", choices: ["ignored"], proposal: rawProposal({ evidenceIds: ["ads:1", "invented"], productId: "ghost" }) },
    MATERIALS,
  );
  assert.equal(reply.message, "Here is a price test.");
  assert.equal(reply.proposal?.productId, null);
  assert.deepEqual(reply.proposal?.evidence.map(({ eventId }) => eventId), ["ads:1"]);
  assert.deepEqual(reply.proposal?.campaign, {
    name: "Price per meal",
    goal: "sales",
    context: { format: "image", platforms: ["instagram"], markets: ["FR"] },
  });
  assert.deepEqual(reply.choices, [], "a proposed test needs no quick answers");
  const quick = checkReply({ message: "Here is one.", choices: [], proposal: rawProposal({ campaign: null }) }, MATERIALS);
  assert.equal(quick.proposal?.campaign, null, "without /campaign the test has no setup and starts as a default campaign");
  const question = checkReply({ message: "Which product?", choices: [" Fish Small Bites ", ""], proposal: null }, MATERIALS);
  assert.equal(question.proposal, null);
  assert.deepEqual(question.choices, ["Fish Small Bites"]);
});

test("the campaign keeps the form's rules: dates and a discount the form would refuse are dropped, not the campaign", () => {
  const base = rawProposal().campaign;
  assert.deepEqual(
    checkCampaign({ ...base, startDate: "2026-12-10", endDate: "2026-12-24", offer: "promotion", discountPercent: 20 }, "x").context,
    { format: "image", platforms: ["instagram"], markets: ["FR"], startDate: "2026-12-10", endDate: "2026-12-24", offer: "promotion", discountPercent: 20 },
  );
  assert.deepEqual(
    checkCampaign({ ...base, markets: [], startDate: "2026-12-24", endDate: "2026-12-10" }, "x").context,
    { format: "image", platforms: ["instagram"] },
    "an end before the start drops the dates",
  );
  assert.equal(checkCampaign({ ...base, offer: "regular_price", discountPercent: 20 }, "x").context.discountPercent, undefined);
  assert.equal(checkCampaign({ ...base, name: "  " }, "The test title").name, "The test title");
});

test("a new test replaces the conversation's last one only while that one still waits", () => {
  assert.equal(waitingChatProposal([message("strategist", proposal("a", "open")), message("brand")]), "a");
  assert.equal(waitingChatProposal([message("strategist", proposal("a", "open")), message("strategist", proposal("b", "started"))]), null);
  assert.equal(waitingChatProposal([]), null);
});

test("one turn reads the brand and the conversation, then saves the reply with what it replaces", async () => {
  const saved: unknown[] = [];
  const history = [message("brand"), message("strategist", proposal("old", "open"))];
  const replied = await chatTurn("make it about price instead", {
    loadMaterials: async () => MATERIALS,
    loadHistory: async () => history,
    ask: async (materials, seen, text) => {
      assert.equal(materials.brandName, "Sundays");
      assert.equal(seen, history);
      assert.equal(text, "make it about price instead");
      return { message: "Revised.", choices: [], proposal: rawProposal() };
    },
    save: async (text, reply, replaces) => {
      saved.push([text, reply.proposal?.title, replaces]);
    },
  });
  assert.equal(replied, true);
  assert.deepEqual(saved, [["make it about price instead", "Price per meal vs fresh food", "old"]]);
});

test("a question replaces nothing, and a brand that is gone gets no reply", async () => {
  const saved: unknown[] = [];
  const deps = {
    loadMaterials: async () => MATERIALS,
    loadHistory: async () => [message("strategist", proposal("old", "open"))],
    ask: async () => ({ message: "Which product should it sell?", choices: [], proposal: null }),
    save: async (_text: string, _reply: unknown, replaces: string | null) => {
      saved.push(replaces);
    },
  };
  assert.equal(await chatTurn("a test for winter", deps), true);
  assert.deepEqual(saved, [null]);
  assert.equal(await chatTurn("hello", { ...deps, loadMaterials: async () => null }), false);
});
