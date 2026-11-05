import assert from "node:assert/strict";
import { test } from "node:test";
import {
  competitorInputSchema,
  normalizeDomain,
  parsePageCandidates,
  validateSubmission,
} from "../src/competitors";

test("page results keep live pages, most liked first, and flag blue verification", () => {
  const page = (id: string, name: string, likes: number | null, extra = {}) => ({
    page_id: id,
    name,
    likes,
    category: "Pet Supplies",
    verification: "NOT_VERIFIED",
    ig_username: null,
    page_is_deleted: false,
    ...extra,
  });
  const pages = parsePageCandidates({
    searchResults: [
      page("1", "Ollie Shelton", 5),
      page("2", "Ollie", 71841, { verification: "BLUE_VERIFIED", ig_username: "ollie" }),
      page("3", "Ollie old", 900, { page_is_deleted: true }),
      { name: "No id" },
    ],
  });
  assert.deepEqual(
    pages.map(({ pageId, verified, instagram }) => [pageId, verified, instagram]),
    [
      ["2", true, "ollie"],
      ["1", false, null],
    ],
  );
  assert.deepEqual(parsePageCandidates({ unexpected: true }), []);
});

test("a submission keeps only page IDs the search returned and names the fix", () => {
  const options = { ownDomain: "acme.com", seenPageIds: new Set(["42"]) };
  const entry = {
    name: "Rival",
    domain: "https://www.Rival.com/shop",
    metaPageId: "42",
    type: "direct",
  };
  assert.deepEqual(
    validateSubmission({ competitors: [entry] }, options),
    {
      competitors: [
        { name: "Rival", domain: "rival.com", metaPageId: "42", type: "direct" },
      ],
    },
  );
  const unseen = validateSubmission(
    { competitors: [{ ...entry, metaPageId: "7" }] },
    options,
  );
  assert.match("error" in unseen ? unseen.error : "", /"Rival": page 7/);
  const own = validateSubmission(
    { competitors: [{ ...entry, domain: "acme.com" }] },
    options,
  );
  assert.match("error" in own ? own.error : "", /own domain/);
  const twice = validateSubmission(
    { competitors: [entry, { ...entry, name: "rival" }] },
    options,
  );
  assert.match("error" in twice ? twice.error : "", /listed twice/);
});

test("user input normalizes domains and TikTok handles and treats blanks as empty", () => {
  assert.equal(normalizeDomain("not a domain"), null);
  assert.deepEqual(
    competitorInputSchema.parse({
      name: " Rival ",
      type: "substitute",
      metaPageId: "",
      domain: "www.rival.co.uk/",
      tiktokHandle: "https://www.tiktok.com/@rival.pets?lang=en",
    }),
    {
      name: "Rival",
      type: "substitute",
      metaPageId: null,
      domain: "rival.co.uk",
      tiktokHandle: "rival.pets",
    },
  );
  assert.throws(() =>
    competitorInputSchema.parse({
      name: "Rival",
      type: "direct",
      metaPageId: null,
      domain: null,
      tiktokHandle: "not a handle!",
    }),
  );
});
