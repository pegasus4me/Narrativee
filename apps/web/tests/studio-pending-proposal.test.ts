import assert from "node:assert/strict";
import test from "node:test";
import type { StudioMessage } from "../lib/api/studio";
import { pendingProposal } from "../lib/studio-pending-proposal";

const message = (
  id: string,
  approval?: StudioMessage["approval"],
): StudioMessage => ({
  id,
  role: "assistant",
  content: id,
  createdAt: "2026-10-22T08:00:00.000Z",
  approval,
});
const pending = {
  status: "pending",
  kind: "campaign_creation",
  brief: "Variante 1/3",
} as const;

test("the pending proposal is found on the assistant reply itself", () => {
  const proposal = message("proposal", pending);
  assert.equal(
    pendingProposal({
      assistantMessage: proposal,
      collaborationMessages: [message("brand review")],
    }),
    proposal,
  );
});

test("a reply without a pending proposal is a question, not a creative", () => {
  assert.equal(
    pendingProposal({
      assistantMessage: message("Which product photo should I use?"),
      collaborationMessages: [
        message("done", { ...pending, status: "completed" }),
      ],
    }),
    null,
  );
});
