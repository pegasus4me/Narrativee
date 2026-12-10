import assert from "node:assert/strict";
import test from "node:test";
import { matchingCommands, splitCommand } from "../app/components/home/strategist-commands";

test("commands are listed while typed and set apart in a sent message", () => {
  assert.deepEqual(matchingCommands("/").map(({ command }) => command), ["/campaign"]);
  assert.deepEqual(matchingCommands("/CAM").map(({ command }) => command), ["/campaign"]);
  assert.deepEqual(matchingCommands("/campaign "), [], "a completed command closes the list");
  assert.deepEqual(matchingCommands("/x"), []);
  assert.deepEqual(matchingCommands("campaign"), []);
  assert.deepEqual(splitCommand("/campaign for the Tree Runner"), { command: "/campaign", rest: " for the Tree Runner" });
  assert.deepEqual(splitCommand("/campaigns"), { command: null, rest: "/campaigns" });
});
