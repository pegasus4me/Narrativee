import assert from "node:assert/strict";
import test from "node:test";
import {
  isSpeech,
  researchProduct,
  voiceSample,
  type ProductResearchReader,
  type VoiceQuote,
} from "../src/product-research";
import {
  normalizeAmazonProducts,
  normalizeRedditComments,
  normalizeTiktokVideos,
  normalizeTrustpilot,
} from "../src/product-research/product-research.reader";
import { checkAudienceInsights } from "../src/studio/harness/audience-insights";

const voice = (overrides: Partial<VoiceQuote>): VoiceQuote => ({
  source: "amazon",
  where: "Amazon · ZIWI Peak Beef",
  about: "competitor",
  text: "Tiny tiny bag of dog food for sixty dollars",
  rating: 1,
  likes: 0,
  url: "https://www.amazon.com/dp/B00JFAXFEO",
  ...overrides,
});

test("provider responses become quotes and threads, in the shapes treg returned live", () => {
  const products = normalizeAmazonProducts({
    tasks: [
      {
        result: [
          {
            items: [
              {
                data_asin: "B00JFAXFEO",
                title: "ZIWI Peak Beef",
                rating: { votes_count: 1400 },
              },
              { data_asin: "bad", title: "x" },
            ],
          },
        ],
      },
    ],
  });
  assert.deepEqual(products, [
    {
      where: "Amazon · ZIWI Peak Beef",
      url: "https://www.amazon.com/dp/B00JFAXFEO",
      ref: "B00JFAXFEO",
      weight: 1400,
    },
  ]);

  const [review] = normalizeTrustpilot(
    {
      data: {
        rows: [
          {
            url: "https://www.trustpilot.com/reviews/1",
            rating: 2,
            title: "Why are their bag sizes such a mystery…",
            text: "They don't publish sizes.",
            likes: 0,
          },
        ],
      },
    },
    "sundaysfordogs.com",
  );
  assert.equal(review?.where, "Trustpilot · sundaysfordogs.com");
  assert.equal(
    review?.text,
    "Why are their bag sizes such a mystery…. They don't publish sizes.",
  );

  const [video] = normalizeTiktokVideos({
    data: {
      aweme_list: [],
      search_item_list: [
        {
          aweme_info: {
            aweme_id: "7494094824644152606",
            desc: "my honest review",
            statistics: { comment_count: 27 },
            author: { unique_id: "saintnick" },
          },
        },
      ],
    },
  });
  assert.equal(
    video?.url,
    "https://www.tiktok.com/@saintnick/video/7494094824644152606",
  );
  assert.equal(video?.weight, 27);

  const thread = {
    where: "r/DogFood · Affordable air dried food?",
    url: "https://www.reddit.com/r/DogFood/comments/197251q/",
    ref: "x",
    weight: 6,
  };
  const comments = normalizeRedditComments(
    {
      post: {
        title: "Affordable air dried food?",
        selftext: "Serving was too small for his appetite.",
      },
      comments: [
        {
          body: "Air drying is an expensive process.",
          score: 2,
          url: "https://www.reddit.com/c/1",
          replies: {
            items: [
              {
                body: "[deleted]",
                score: 0,
                url: "https://www.reddit.com/c/2",
              },
            ],
          },
        },
      ],
    },
    thread,
  );
  assert.deepEqual(
    comments.map(({ text }) => text),
    [
      "Affordable air dried food?. Serving was too small for his appetite.",
      "Air drying is an expensive process.",
    ],
  );
});

test("emojis, tags and one-word comments are noise", () => {
  assert.equal(isSpeech("🥰🥰🥰"), false);
  assert.equal(isSpeech("@georgethewire"), false);
  assert.equal(isSpeech("So cute"), false);
  assert.equal(isSpeech("I use it for training treats, not as food"), true);
});

test("a failed source is listed and the others still count", async () => {
  const reader: ProductResearchReader = {
    trustpilotReviews: async () => [
      voice({
        source: "trustpilot",
        where: "Trustpilot · sundaysfordogs.com",
        text: "Impossible to cancel the subscription they signed me up for",
      }),
    ],
    amazonProducts: async () => [
      {
        where: "Amazon · Sundays Beef",
        url: "https://a/1",
        ref: "A",
        weight: 5,
      },
      {
        where: "Amazon · ZIWI Peak Beef",
        url: "https://a/2",
        ref: "B",
        weight: 9,
      },
    ],
    amazonReviews: async (product) => [
      voice({ where: product.where, url: product.url }),
    ],
    redditThreads: async () => {
      throw new Error("down");
    },
    redditComments: async () => [],
    tiktokVideos: async () => [
      { where: "TikTok @a · review", url: "https://t/1", ref: "1", weight: 0 },
    ],
    tiktokComments: async () => [voice({ source: "tiktok" })],
  };
  const research = await researchProduct(reader, {
    query: "air dried dog food",
    brandName: "Sundays",
    brandDomain: "sundaysfordogs.com",
    competitorDomains: [],
  });
  assert.deepEqual(research.failed, ["reddit"]);
  // Same words twice count once; a video nobody commented on is not read.
  assert.deepEqual(research.read, {
    trustpilot: 1,
    amazon: 1,
    reddit: 0,
    tiktok: 0,
  });
  assert.deepEqual(
    research.quotes.map(({ where, about }) => [where, about]),
    [
      ["Trustpilot · sundaysfordogs.com", "brand"],
      ["Amazon · ZIWI Peak Beef", "competitor"],
    ],
  );
});

test("the sample keeps complaints in view beside the most liked praise", () => {
  const research = {
    query: "q",
    read: { trustpilot: 0, amazon: 4, reddit: 0, tiktok: 0 },
    failed: [],
    quotes: [
      voice({
        text: "Best food ever my dog loves it so much",
        rating: 5,
        likes: 50,
      }),
      voice({
        text: "Dogs love it and the price is fine",
        rating: 5,
        likes: 40,
      }),
      voice({
        text: "Gave both my dogs terrible diarrhea for days",
        rating: 1,
        likes: 0,
      }),
      voice({
        text: "Pieces are very hard with sharp corners",
        rating: 2,
        likes: 0,
      }),
    ],
  };
  const texts = voiceSample(research, 2).map(({ text }) => text);
  assert.equal(texts.length, 2);
  assert.ok(texts.includes("Best food ever my dog loves it so much"));
  assert.ok(
    texts.some((text) => text.includes("diarrhea") || text.includes("hard")),
  );
});

test("an insight may rest on a buyer voice, rewritten in the stored words and link", () => {
  const productResearch = {
    query: "q",
    read: { trustpilot: 0, amazon: 1, reddit: 0, tiktok: 0 },
    failed: [],
    quotes: [voice({})],
  };
  const [insight] = checkAudienceInsights(
    {
      insights: [
        {
          kind: "objection",
          insight: "Rival air-dried food feels overpriced for the bag size.",
          evidence: [
            {
              kind: "voice",
              label: "amazon · ziwi peak beef",
              detail: "tiny tiny bag",
              url: null,
            },
          ],
        },
        {
          kind: "pain",
          insight: "Owners fear stomach upsets when switching food.",
          evidence: [
            {
              kind: "voice",
              label: "Amazon · ZIWI Peak Beef",
              detail: "Tiny tiny bag of dog food",
              url: null,
            },
          ],
        },
      ],
    },
    { productResearch },
  );
  assert.deepEqual(insight?.evidence, [
    {
      kind: "voice",
      label: "Amazon · ZIWI Peak Beef",
      detail: "Tiny tiny bag of dog food for sixty dollars",
      url: "https://www.amazon.com/dp/B00JFAXFEO",
    },
  ]);
});

test("Jev drops the noise, tags the rest, and a quote it cannot read is kept", async () => {
  const quotes = [
    voice({ text: "Please review the other brand next time thanks" }),
    voice({ text: "They billed me every week without asking first" }),
    voice({ text: "Only food my picky dog will actually eat" }),
  ];
  const reader: ProductResearchReader = {
    trustpilotReviews: async () => [],
    amazonProducts: async () => [
      {
        where: "Amazon · ZIWI Peak Beef",
        url: "https://a/1",
        ref: "A",
        weight: 1,
      },
    ],
    amazonReviews: async () => quotes,
    redditThreads: async () => [],
    redditComments: async () => [],
    tiktokVideos: async () => [],
    tiktokComments: async () => [],
  };
  const research = await researchProduct(
    reader,
    {
      query: "q",
      brandName: "Sundays",
      brandDomain: null,
      competitorDomains: [],
    },
    async (text) => {
      if (text.startsWith("Only")) throw new Error("529");
      return text.startsWith("Please")
        ? { useful: 0.14, kind: "other", confidence: 0.4 }
        : { useful: 0.47, kind: "pain", confidence: 0.95 };
    },
  );
  assert.deepEqual(
    research.quotes.map(({ text, kind }) => [text, kind]),
    [
      ["They billed me every week without asking first", "pain"],
      ["Only food my picky dog will actually eat", undefined],
    ],
  );
  assert.equal(research.read.amazon, 2);
  // A pain with no rating still takes a complaint's slot beside better-liked praise.
  const sample = voiceSample(
    {
      ...research,
      quotes: [
        voice({
          text: "Best food ever my dog loves it so much",
          rating: null,
          likes: 90,
        }),
        voice({
          text: "Dogs love it and the price is fine",
          rating: null,
          likes: 80,
        }),
        ...research.quotes,
      ],
    },
    2,
  );
  assert.ok(sample.some(({ kind }) => kind === "pain"));
});
