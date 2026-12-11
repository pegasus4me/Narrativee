import assert from "node:assert/strict";
import test from "node:test";
import { postsWorthReading, readMentions } from "../src/Brand/brand-listening/brand-listening";
import type {
  ListenedPost,
  ListeningReader,
  MentionAnalysis,
  RawMention,
} from "../src/Brand/brand-listening/brand-listening.types";
import { summarizeBrandVoice } from "../src/Brand/brand-listening/brand-voice";
import { listeningPass, switchOnPass } from "../src/Brand/brand-listening/listen-for-owner";
import { hourlyCron, nextRunAt } from "../src/Brand/brand-listening/research-schedule";
import { buildResearchTimeline, timelineFeed } from "../src/Brand/brand-listening/research-timeline";
import {
  socialHandlesFromLinks,
  trustpilotDomain,
} from "../src/Brand/brand-listening/social-handles";
import {
  normalizeInstagramComments,
  normalizeInstagramPosts,
  normalizeRedditPosts,
  normalizeTiktokComments,
  normalizeTrustpilotReviews,
  reviewText,
} from "../src/Brand/brand-listening/treg-listening";

const post: ListenedPost = {
  url: "https://www.instagram.com/p/Dga83v5lIpz/",
  caption: "Your Wool Cruiser has a past.",
  comments: 2,
  publishedAt: "2026-12-01T10:00:00.000Z",
};

test("social handles come from homepage links, skipping post and share pages", () => {
  assert.deepEqual(
    socialHandlesFromLinks([
      "https://www.instagram.com/p/Dga83v5lIpz/",
      "https://www.instagram.com/allbirds/",
      "https://www.tiktok.com/@allbirds?lang=en",
      "https://www.instagram.com/someone_else/",
      "not a url",
    ]),
    { instagram: "allbirds", tiktok: "allbirds" },
  );
  assert.deepEqual(socialHandlesFromLinks(["https://www.tiktok.com/tag/shoes"]), {});
  assert.equal(trustpilotDomain("https://www.allbirds.com/pages/x"), "allbirds.com");
  assert.equal(trustpilotDomain(null), null);
});

test("instagram posts and comments parse from the provider's shape", () => {
  const posts = normalizeInstagramPosts({
    items: [
      { code: "Dga83v5lIpz", taken_at: 1796160690, comment_count: 2, caption: { text: "Wool" } },
      { code: "bad code!", comment_count: 1 },
    ],
  });
  assert.equal(posts.length, 1);
  assert.equal(posts[0]?.url, "https://www.instagram.com/p/Dga83v5lIpz/");
  const comments = normalizeInstagramComments(
    {
      comments: [
        { id: "1", text: " So comfy ", comment_like_count: 4, created_at: "2026-12-01T00:00:00.000Z" },
        { id: "2", text: "   ", comment_like_count: 0 },
      ],
    },
    post,
  );
  assert.deepEqual(
    comments.map(({ externalId, text, likes, context }) => ({ externalId, text, likes, context })),
    [{ externalId: "1", text: "So comfy", likes: 4, context: post.caption }],
  );
});

test("a tiktok comment without an id still gets a stable one", () => {
  const read = () =>
    normalizeTiktokComments({ comments: [{ text: "runs small", digg_count: 3 }] }, post);
  assert.equal(read()[0]?.externalId, read()[0]?.externalId);
  assert.equal(read()[0]?.externalId.length, 32);
});

test("trustpilot reviews join title and text and keep the rating", () => {
  const [review] = normalizeTrustpilotReviews({
    rows: [
      { review_id: "r1", url: "https://www.trustpilot.com/reviews/r1", rating: 2, title: "Fell apart", text: "After two months.", likes: 0, date: "2026-11-01T00:00:00.000Z" },
      { review_id: "r2", url: "https://www.trustpilot.com/reviews/r2", rating: 9, title: "x", text: "y" },
    ],
  });
  assert.equal(review?.text, "Fell apart. After two months.");
  assert.equal(review?.rating, 2);
  assert.equal(normalizeTrustpilotReviews({ rows: null }).length, 0);
  assert.equal(reviewText("Great service…", "Great service and support."), "Great service and support.");
  assert.equal(reviewText("", "Only text"), "Only text");
});

test("reddit posts read title, body and subreddit", () => {
  const [mention] = normalizeRedditPosts({
    posts: [
      { id: "abc", url: "https://www.reddit.com/r/running/comments/abc/x/", subreddit: "running", title: "Allbirds for long runs?", selftext: "Thinking of buying.", score: 12, created_utc: 1796160690 },
    ],
  });
  assert.equal(mention?.text, "Allbirds for long runs?\nThinking of buying.");
  assert.equal(mention?.context, "r/running");
  assert.equal(mention?.likes, 12);
});

test("only the newest posts that have comments are read", () => {
  const at = (day: number, comments: number): ListenedPost => ({
    ...post,
    url: `https://x/${day}`,
    comments,
    publishedAt: `2026-11-0${day}T00:00:00.000Z`,
  });
  assert.deepEqual(
    postsWorthReading([at(1, 5), at(2, 0), at(3, 1), at(4, 2), at(5, 9)]).map((p) => p.url),
    ["https://x/5", "https://x/4", "https://x/3"],
  );
});

test("one failing source does not hide what the others found", async () => {
  const mention = (source: RawMention["source"]): RawMention => ({
    source,
    externalId: source,
    url: "https://x",
    text: source,
    rating: null,
    likes: 0,
    context: null,
    publishedAt: null,
  });
  const reader: ListeningReader = {
    instagramPosts: async () => {
      throw new Error("blocked");
    },
    instagramComments: async () => [],
    tiktokPosts: async () => [post],
    tiktokComments: async () => [mention("tiktok")],
    trustpilotReviews: async () => [mention("trustpilot")],
    redditPosts: async (query) => (query === "Allbirds" ? [mention("reddit")] : []),
  };
  const result = await readMentions(
    { id: "b", name: "Allbirds", url: "https://allbirds.com", handles: { instagram: "allbirds", tiktok: "allbirds" } },
    reader,
  );
  assert.equal(result.failed, 1);
  assert.deepEqual(result.mentions.map((m) => m.source), ["tiktok", "trustpilot", "reddit"]);
});

test("the brand voice groups relevant mentions into themes, biggest first, quoting the most liked", () => {
  const said = (
    text: string,
    likes: number,
    analysis: Partial<MentionAnalysis>,
  ) => ({
    source: "instagram" as const,
    url: `https://x/${text}`,
    text,
    likes,
    analysis: { relevant: true, sentiment: "negative", kind: "complaint", topic: "sizing", ...analysis } as MentionAnalysis,
  });
  const voice = summarizeBrandVoice([
    said("runs small", 1, {}),
    said("size up!", 9, {}),
    said("so comfy", 3, { sentiment: "positive", kind: "praise", topic: "comfort" }),
    said("win a pair", 50, { relevant: false }),
  ]);
  assert.equal(voice.mentions, 3);
  assert.deepEqual(voice.sentiment, { positive: 1, negative: 2, neutral: 0, mixed: 0 });
  assert.deepEqual(
    voice.themes.map(({ kind, topic, count }) => ({ kind, topic, count })),
    [
      { kind: "complaint", topic: "sizing", count: 2 },
      { kind: "praise", topic: "comfort", count: 1 },
    ],
  );
  assert.equal(voice.themes[0]?.quotes[0]?.text, "size up!");
});

test("scheduled passes bill once an hour, switch-on passes once a minute and never collide with them", () => {
  const at = new Date("2026-12-02T08:41:30.000Z");
  assert.equal(listeningPass(at), "2026-12-02T08");
  assert.equal(listeningPass(new Date("2026-12-02T08:59:59.000Z")), listeningPass(at));
  assert.equal(switchOnPass(at), "switch:2026-12-02T08:41");
  assert.notEqual(switchOnPass(at), switchOnPass(new Date("2026-12-02T08:42:00.000Z")));
});

const seenAt = (iso: string) => new Date(iso);

test("the research timeline groups customer mentions per day, source and theme, and competitor ads per day and competitor", () => {
  const mention = (id: string, at: string, likes: number, topic = "durability") => ({
    id,
    source: "trustpilot" as const,
    url: `https://www.trustpilot.com/reviews/${id}`,
    text: `review ${id}`,
    rating: 2,
    likes,
    analysis: { relevant: true, sentiment: "negative", kind: "complaint", topic } as MentionAnalysis,
    publishedAt: null,
    firstSeenAt: seenAt(at),
  });
  const ad = (id: string, at: string, text: string) => ({
    id,
    competitorId: "c1",
    competitorName: "Handsmith",
    ad: { id, advertiser: "Handsmith", text, imageUrl: null, videoUrl: null, sourceUrl: `https://www.facebook.com/ads/library/?id=${id}`, active: true },
    firstSeenAt: seenAt(at),
  });
  const events = buildResearchTimeline({
    mentions: [
      mention("a", "2026-12-02T08:05:00.000Z", 1),
      mention("b", "2026-12-02T08:06:00.000Z", 7),
      mention("c", "2026-12-01T20:00:00.000Z", 3),
      mention("d", "2026-12-02T08:07:00.000Z", 0, "sizing"),
    ],
    ads: [
      ad("1", "2026-12-02T06:10:00.000Z", ""),
      ad("2", "2026-12-02T06:11:00.000Z", "No greasy feel."),
    ],
    posts: [],
    trends: [
      { id: "t1", term: "dog food", query: "best fresh dog food", growth: 50, isBreakout: false, geo: "US", url: "https://trends.google.com/x", why: "Buyers compare fresh brands.", firstSeenAt: seenAt("2026-12-02T09:00:00.000Z") },
    ],
  });
  assert.deepEqual(
    events.map((event) => [event.type, event.at, "count" in event ? event.count : null]),
    [
      ["trend", "2026-12-02T09:00:00.000Z", null],
      ["mentions", "2026-12-02T08:07:00.000Z", 1],
      ["mentions", "2026-12-02T08:06:00.000Z", 2],
      ["competitor-ads", "2026-12-02T06:11:00.000Z", 2],
      ["mentions", "2026-12-01T20:00:00.000Z", 1],
    ],
  );
  const manyTrends = Array.from({ length: 8 }, (_, index) => ({
    id: `t${index}`, term: "dog food", query: `search ${index}`, growth: index * 10, isBreakout: index === 0, geo: "US",
    url: "https://trends.google.com/x", why: "why", firstSeenAt: seenAt("2026-12-02T09:00:00.000Z"),
  }));
  assert.deepEqual(
    buildResearchTimeline({ mentions: [], ads: [], posts: [], trends: manyTrends }).map((event) => event.type === "trend" && event.query),
    ["search 0", "search 7", "search 6", "search 5", "search 4"],
    "only the day's five strongest searches, Breakouts first",
  );
  const trend = events[0];
  assert.equal(trend?.type === "trend" && trend.query, "best fresh dog food");
  const durability = events[2];
  assert.equal(durability?.type === "mentions" && durability.quote, "review b");
  const ads = events[3];
  assert.equal(ads?.type === "competitor-ads" && ads.text, "No greasy feel.");
  assert.deepEqual(events.map(timelineFeed), ["trends", "customers", "customers", "competitors", "customers"]);
  assert.equal(buildResearchTimeline({ mentions: [], ads: [], posts: [], trends: [] }).length, 0);
});

test("next checks are the next scheduled hour, rolling over to tomorrow", () => {
  assert.equal(nextRunAt([8, 20], seenAt("2026-12-02T07:59:00.000Z")).toISOString(), "2026-12-02T08:00:00.000Z");
  assert.equal(nextRunAt([8, 20], seenAt("2026-12-02T08:00:00.000Z")).toISOString(), "2026-12-02T20:00:00.000Z");
  assert.equal(nextRunAt([8, 20], seenAt("2026-12-02T21:00:00.000Z")).toISOString(), "2026-12-03T08:00:00.000Z");
  assert.equal(hourlyCron([6, 18]), "0 6,18 * * *");
});
