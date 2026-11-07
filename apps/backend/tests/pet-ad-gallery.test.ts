import assert from "node:assert/strict";
import test from "node:test";
import type { AdReference } from "../src/ad-references/ad-references.types";
import { createPetAdGallery } from "../src/pet-ad-gallery/pet-ad-gallery.service";

const ad = (id: string, overrides: Partial<AdReference> = {}): AdReference => ({
  id,
  advertiser: "Chewy",
  text: "Copy",
  imageUrl: `https://scontent.xx.fbcdn.net/${id}.jpg`,
  videoUrl: null,
  sourceUrl: `https://www.facebook.com/ads/library/?id=${id}`,
  active: true,
  ...overrides,
});

test("serves only allow-listed brands and keeps static image ads", async () => {
  const pages: string[] = [];
  const read = createPetAdGallery(async (pageId) => {
    pages.push(pageId);
    return [ad("1"), ad("2", { videoUrl: "https://video" }), ad("3", { imageUrl: null })];
  });
  assert.equal(await read("not-a-brand"), null);
  const ads = await read("chewy");
  assert.deepEqual(ads?.map((item) => item.id), ["1"]);
  assert.deepEqual(pages, ["179450065439629"]);
});

test("caches a brand for 12 hours but retries after a failure", async () => {
  let clock = 0;
  let calls = 0;
  let shouldFail = true;
  const read = createPetAdGallery(async () => {
    calls++;
    if (shouldFail) throw new Error("provider down");
    return [ad("1")];
  }, () => clock);
  await assert.rejects(read("chewy"));
  await new Promise((resolve) => setImmediate(resolve));
  shouldFail = false;
  await read("chewy");
  await read("chewy");
  assert.equal(calls, 2);
  clock += 12 * 60 * 60 * 1000 + 1;
  await read("chewy");
  assert.equal(calls, 3);
});
