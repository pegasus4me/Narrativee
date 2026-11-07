import assert from "node:assert/strict";
import test from "node:test";
import { nameUnplacedCreatives } from "../src/studio/unplaced-creatives";

const at = (minute: number) => new Date(Date.UTC(2026, 9, 22, 8, minute));

test("generated images are named in order from the delivery that followed them", () => {
  const names = nameUnplacedCreatives(
    [
      { id: "portrait", projectId: "p", createdAt: at(1), source: "generated" as const },
      { id: "square", projectId: "p", createdAt: at(2), source: "generated" as const },
      { id: "upload", projectId: "p", createdAt: at(10), source: "generated" as const },
    ],
    [
      {
        projectId: "p",
        content:
          "### Proposed direction\nApprove to generate 2 complete creative images.\n- Not a delivery",
        createdAt: at(0),
      },
      {
        projectId: "p",
        content:
          "Created 2 complete creative images.\n\n- Variante 1 · 4:5\n- Variante 1 · 1:1\n\nSelect an image to request changes or export it.",
        createdAt: at(3),
      },
    ],
  );
  assert.deepEqual(Object.fromEntries(names), {
    portrait: "Variante 1 · 4:5",
    square: "Variante 1 · 1:1",
  });
});

test("an upload or imported ad reference is never named as a creative, even before a delivery", () => {
  const names = nameUnplacedCreatives(
    [
      { id: "reference", projectId: "p", createdAt: at(1), source: "upload" },
      { id: "portrait", projectId: "p", createdAt: at(2), source: "generated" },
    ],
    [
      {
        projectId: "p",
        content: "Created 1 complete creative image.\n\n- Variante 1 · 4:5\n\nSelect an image.",
        createdAt: at(3),
      },
    ],
  );
  assert.deepEqual(Object.fromEntries(names), { portrait: "Variante 1 · 4:5" });
});
