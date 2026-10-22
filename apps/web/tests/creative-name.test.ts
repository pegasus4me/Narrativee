import assert from "node:assert/strict";
import test from "node:test";
import { splitCreativeName } from "../lib/creative-name";

test("a generated Facebook name becomes a logo and the creative's own title", () => {
  assert.deepEqual(
    splitCreativeName(
      "Facebook · 1080 × 1350 px · Variante 1/3 — Deux repères, un pack · 4:5",
    ),
    {
      platform: "facebook",
      title: "Variante 1/3 — Deux repères, un pack · 4:5",
    },
  );
});

test("other names are shown unchanged", () => {
  for (const name of [
    "Any platform · 1080 × 1080 px · Concept",
    "Creative Image",
  ])
    assert.deepEqual(splitCreativeName(name), { platform: null, title: name });
});
