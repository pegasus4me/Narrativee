import assert from "node:assert/strict";
import { test } from "node:test";
import type OpenAI from "openai";
import {
  decodeSocialPost,
  mostViewed,
  normalizeComments,
  normalizeProfileVideos,
  normalizeSearchVideos,
  normalizeTranscript,
  type SocialPost,
} from "../src/competitors";

const video = (id: string, views: number) => ({
  aweme_id: id,
  desc: `Video ${id}`,
  create_time: 1792085201,
  url: `https://www.tiktok.com/@rival/video/${id}`,
  is_ad: false,
  author: { unique_id: "rival" },
  statistics: { play_count: views, digg_count: 10, comment_count: 4, share_count: 1 },
  video: { duration: 64065 },
});

test("search rows read the same trimmed or wrapped in aweme_info, and malformed rows are dropped", () => {
  const posts = normalizeSearchVideos({
    search_item_list: [
      video("111", 500),
      { aweme_info: video("222", 900) },
      { aweme_info: { aweme_id: "not-a-number" } },
    ],
  });
  assert.deepEqual(
    posts.map(({ postId, views }) => ({ postId, views })),
    [
      { postId: "111", views: 500 },
      { postId: "222", views: 900 },
    ],
  );
  assert.equal(posts[0]!.durationSeconds, 64);
  assert.equal(posts[0]!.postedAt, "2026-10-15T17:26:41.000Z");
});

test("profile videos build a URL when TikTok leaves it out, and most-viewed keeps the top posts with views", () => {
  const { url: _url, ...withoutUrl } = video("333", 50);
  const posts = normalizeProfileVideos({
    aweme_list: [withoutUrl, video("444", 0), video("555", 9000)],
  });
  assert.equal(posts[0]!.url, "https://www.tiktok.com/@rival/video/333");
  assert.deepEqual(
    mostViewed(posts, 5).map(({ postId }) => postId),
    ["555", "333"],
  );
});

test("transcripts keep timed spoken lines and comments keep text with likes", () => {
  assert.deepEqual(
    normalizeTranscript({
      transcript_with_timestamp: [
        { start: 0, end: 3.6, text: " How to make dog food. " },
        { start: 3.7, end: 4, text: "  " },
      ],
    }),
    [{ startSeconds: 0, text: "How to make dog food." }],
  );
  assert.deepEqual(normalizeTranscript({ transcript: null }), []);
  assert.deepEqual(
    normalizeComments({ comments: [{ text: "How does this compare cost wise?", digg_count: 12 }] }),
    [{ text: "How does this compare cost wise?", likes: 12 }],
  );
});

test("decoding keeps only buyer phrases quoted verbatim from the comments", async () => {
  const fakeClient = {
    responses: {
      parse: async () => ({
        output_parsed: {
          hook: "How to make homemade dog food",
          hookType: "how-to",
          tension: "Is homemade complete?",
          payoff: "A balanced recipe",
          objections: ["Cost compared to kibble"],
          buyerLanguage: ["compare cost wise", "cheaper than kibble"],
          desires: ["Dogs living longer"],
        },
      }),
    },
  };
  const post: SocialPost = normalizeSearchVideos({ search_item_list: [video("666", 10)] })[0]!;
  const insight = await decodeSocialPost(
    fakeClient as unknown as OpenAI,
    "test-model",
    {
      post,
      transcript: [],
      comments: [{ text: "How does this Compare  cost wise with kibble?", likes: 3 }],
    },
  );
  assert.deepEqual(insight.buyerLanguage, ["compare cost wise"]);
  assert.equal(insight.hasTranscript, false);
});
