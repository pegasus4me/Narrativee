import assert from "node:assert/strict";
import test from "node:test";
import {
  angleCreativeOutputs,
  buildAngleCreativeBrief,
  productPhotoReferenceIds,
  referenceAdCandidates,
  referenceImageUrl,
} from "../lib/angle-creative-brief";
import type { CreativeAngle } from "../lib/api/harness";

const angle: CreativeAngle = {
  id: "routine",
  title: "Le repas qui suit ton rythme",
  audience: "Actifs pressés",
  problem: "Pas le temps de déjeuner correctement",
  message: "Un repas complet prêt à boire",
  hook: "35 g de protéines, zéro préparation",
  visualDirection: "Bouteille sur un bureau, lumière du matin",
  rationale: "yfood mise sur la praticité",
  hypothesis: "Une accroche chiffrée augmente le CTR",
  sourceUrls: ["https://www.facebook.com/ads/library/?id=1"],
};

test("an angle asks for one 4:5 image and passes the Studio output rules", () => {
  const outputs = angleCreativeOutputs();
  assert.deepEqual(
    outputs.map(({ formatId }) => formatId),
    ["portrait_1080"],
  );
  // Mirrors campaignOutputsSchema: the creator route rejects a repeated platform and size.
  const keys = outputs.map(
    ({ platform, width, height }) => `${platform}:${width}:${height}`,
  );
  assert.equal(new Set(keys).size, keys.length);
});

test("each angle gets its own composition so angles do not share one layout", () => {
  const compositions = new Set(
    ["a", "b", "c", "d", "e", "f"].map((id) =>
      buildAngleCreativeBrief({ ...angle, id }).match(/Composition imposée : ([^.]*)\./)?.[1],
    ),
  );
  assert.ok(compositions.size > 1);
});

test("the creation brief carries the approved angle and forbids invented offers", () => {
  const brief = buildAngleCreativeBrief(angle);
  for (const field of [
    angle.title,
    angle.hook,
    angle.message,
    angle.visualDirection,
  ])
    assert.ok(brief.includes(field), field);
  assert.match(brief, /N'invente ni promotion/);
});

const competitorAd = {
  advertiser: "Fruggies",
  text: "Challenge : 30 secondes pour 200g de fruits et légumes",
  landingUrl: null,
  active: true,
  relevance: "Close substitute for a daily nutrition drink.",
};

test("reference candidates keep ads with an image, in ranking order", () => {
  const candidates = referenceAdCandidates({
    competitorAds: [
      {
        ...competitorAd,
        id: "unranked",
        sourceUrl: "https://www.facebook.com/ads/library/?id=unranked",
        format: "IMAGE",
        media: ["https://scontent.fbcdn.net/unranked.jpg"],
      },
      {
        ...competitorAd,
        id: "video-only",
        sourceUrl: "https://www.facebook.com/ads/library/?id=video-only",
        format: "VIDEO",
        media: ["https://video.fbcdn.net/ad.mp4"],
      },
      {
        ...competitorAd,
        id: "9",
        sourceUrl: "https://www.facebook.com/ads/library/?id=9",
        format: "VIDEO",
        media: [
          "https://scontent.fbcdn.net/preview.jpg",
          "https://video.fbcdn.net/9.mp4",
        ],
      },
    ],
    adRanking: {
      ads: [
        {
          rank: 1,
          adId: "9",
          advertiser: "Fruggies",
          sourceUrl: "https://www.facebook.com/ads/library/?id=9",
          daysRunning: 350,
          variantCount: 1,
          signal: { basis: "eu_reach", euReach: 5560522 },
        },
      ],
    },
  });
  assert.deepEqual(
    candidates.map(({ adId, imageUrl }) => [adId, imageUrl]),
    [
      ["9", "https://scontent.fbcdn.net/preview.jpg"],
      ["unranked", "https://scontent.fbcdn.net/unranked.jpg"],
    ],
  );
  assert.match(candidates[0]!.signal, /350 jours de diffusion/);
  assert.equal(candidates[1]!.signal, "");
});

test("a video ad without a preview image cannot be a reference", () => {
  assert.equal(
    referenceImageUrl({ format: "VIDEO", media: ["https://video/ad.mp4"] }),
    null,
  );
  assert.equal(referenceImageUrl({ format: null, media: [] }), null);
});

test("the brief asks to follow the attached references, never their brand", () => {
  const brief = buildAngleCreativeBrief(angle, [
    { advertiser: "Fruggies", signal: "350 jours de diffusion", text: "" },
  ]);
  assert.match(brief, /reprends leur composition/);
  assert.match(brief, /Ne reprends jamais leur marque, leur logo, leur monogramme/);
  assert.match(brief, /1\. Fruggies \(350 jours de diffusion\)/);
  assert.doesNotMatch(brief, /à ne pas copier/);
});

test("without references the brief names no competitor ad", () => {
  assert.doesNotMatch(buildAngleCreativeBrief(angle), /Pubs de référence/);
});

test("a long angle still fits the Studio message limit", () => {
  const long = "x".repeat(1500);
  const brief = buildAngleCreativeBrief(
    {
      ...angle,
      rationale: long,
      visualDirection: long,
      problem: long,
      message: long,
      audience: long,
    },
    Array.from({ length: 3 }, () => ({
      advertiser: "Brand",
      signal: "reach UE 1",
      text: long,
    })),
  );
  assert.ok(brief.length <= 4000, String(brief.length));
  assert.match(brief, /N'invente ni promotion/);
});

test("only the selected product's Brand Brain photos are sent, at most five", () => {
  const assets = [
    { id: "logo", productId: null },
    ...Array.from({ length: 7 }, (_, index) => ({
      id: `photo-${index}`,
      productId: "product-a",
    })),
    { id: "other", productId: "product-b" },
  ];
  assert.deepEqual(productPhotoReferenceIds(assets, "product-a"), [
    "photo-0",
    "photo-1",
    "photo-2",
    "photo-3",
    "photo-4",
  ]);
  assert.deepEqual(productPhotoReferenceIds(assets, "product-c"), []);
});
