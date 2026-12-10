import assert from "node:assert/strict";
import test from "node:test";
import { creativeCode, matchAdsToAssets } from "../src/meta/creative-match";
import type { MetaAd } from "../src/meta/meta-ads";

const first = { id: "aaaaaaaa-1111-4111-8111-111111111111" };
const second = { id: "bbbbbbbb-2222-4222-8222-222222222222" };
const assets = [first, second];

function ad(overrides: Partial<MetaAd>): MetaAd {
  return {
    id: "1",
    name: "Ad",
    accountId: "act_1",
    thumbnailUrl: null,
    imageHashes: [],
    urlTags: "",
    format: "image",
    body: "",
    headline: "",
    ...overrides,
  };
}

test("links through the file name Meta kept for the ad's image", () => {
  const names = new Map([["f551", `promo-${creativeCode(first.id)}.png`]]);
  assert.deepEqual(
    matchAdsToAssets([ad({ imageHashes: ["f551"] })], names, assets),
    [{ assetId: first.id, adId: "1", method: "filename", imageHash: "f551" }],
  );
});

test("falls back to the code in the ad name or url tags", () => {
  const matches = matchAdsToAssets(
    [
      ad({ id: "2", name: `Promo ${creativeCode(second.id).toUpperCase()}` }),
      ad({ id: "3", urlTags: `utm_content=${creativeCode(second.id)}` }),
    ],
    new Map(),
    assets,
  );
  assert.deepEqual(
    matches.map((match) => [match.adId, match.method]),
    [
      ["2", "code"],
      ["3", "code"],
    ],
  );
});

test("a carousel links each of its creatives once, file name winning over ad name", () => {
  const names = new Map([
    ["h1", `a-${creativeCode(first.id)}.png`],
    ["h2", `b-${creativeCode(second.id)}.png`],
  ]);
  const matches = matchAdsToAssets(
    [ad({ imageHashes: ["h1", "h2"], name: creativeCode(first.id) })],
    names,
    assets,
  );
  assert.deepEqual(matches, [
    { assetId: first.id, adId: "1", method: "filename", imageHash: "h1" },
    { assetId: second.id, adId: "1", method: "filename", imageHash: "h2" },
  ]);
});

test("ignores renamed files and unknown codes", () => {
  const names = new Map([["h1", "la-texture-en-clair-contraste-sobre-v4.png"]]);
  assert.deepEqual(
    matchAdsToAssets(
      [ad({ imageHashes: ["h1"], name: "nrv-deadbeef" })],
      names,
      assets,
    ),
    [],
  );
});
