import assert from "node:assert/strict";
import test from "node:test";
import { mentionedAgents } from "../src/studio/agent-mentions";

test("agent mentions resolve canonical names once in user order", () => {
  assert.deepEqual(mentionedAgents("@ATLAS ask @Milo, then @atlas"), [
    "brand",
    "creator",
  ]);
  assert.deepEqual(
    mentionedAgents("@PIXEL use @Scout findings; @sage review. @Scout"),
    ["creator", "research", "brand"],
  );
  assert.deepEqual(mentionedAgents("Hello (@Atlas), ask @Milo!"), [
    "brand",
    "creator",
  ]);
  assert.deepEqual(
    mentionedAgents(
      "@Scouter @sage-old @unknown contact@Milo.com https://example/@Scout @Atlas.example",
    ),
    [],
  );
  assert.deepEqual(
    mentionedAgents("Example `@Milo` or ```\n@Scout\n``` but involve @Atlas"),
    ["brand"],
  );
});
