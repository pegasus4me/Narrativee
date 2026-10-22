import assert from "node:assert/strict";
import test from "node:test";
import {
  ANGLE_CREATIVE_VARIANTS,
  angleCreativeOutputs,
  buildAngleCreativeBrief,
  productPhotoReferenceIds,
  topCompetitorHighlights,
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

test("each variant request asks for 4:5 then 1:1 and passes the Studio output rules", () => {
  const outputs = angleCreativeOutputs();
  assert.deepEqual(
    outputs.map(({ formatId }) => formatId),
    ["portrait_1080", "square_1080"],
  );
  // Mirrors campaignOutputsSchema: the creator route rejects a repeated platform and size.
  const keys = outputs.map(
    ({ platform, width, height }) => `${platform}:${width}:${height}`,
  );
  assert.equal(new Set(keys).size, keys.length);
});

test("variants are numbered so each one differs from the previous ones", () => {
  assert.match(
    buildAngleCreativeBrief(angle, [], 2),
    new RegExp(`variante 2/${ANGLE_CREATIVE_VARIANTS}`),
  );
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

test("the brief names the top-ranked competitor ads with their signals", () => {
  const highlights = topCompetitorHighlights({
    competitorAds: [
      {
        id: "9",
        advertiser: "Fruggies",
        text: "Challenge : 30 secondes pour 200g de fruits et légumes",
        sourceUrl: "https://www.facebook.com/ads/library/?id=9",
        landingUrl: null,
        format: "VIDEO",
        media: [],
        active: true,
        relevance: "Close substitute for a daily nutrition drink.",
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
  const brief = buildAngleCreativeBrief(angle, highlights);
  assert.match(
    brief,
    /1\. Fruggies \(reach UE 5\s560\s522, 350 jours de diffusion, 1 variante\(s\)\) : « Challenge/,
  );
  assert.match(brief, /à ne pas copier/);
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
