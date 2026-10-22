import type { StudioMessage } from "./api/studio";

/** The messages a Studio creator request returns once it finishes. */
export interface StudioCreatorReply {
  readonly assistantMessage: StudioMessage;
  readonly collaborationMessages?: readonly StudioMessage[];
  readonly approvalMessage?: StudioMessage;
}

/**
 * The visual proposal awaiting approval in a creator reply. The proposal is
 * usually the assistant message itself; null means the team replied without
 * proposing a visual (for example with a clarifying question).
 */
export function pendingProposal(
  reply: StudioCreatorReply,
): StudioMessage | null {
  return (
    [
      reply.approvalMessage,
      reply.assistantMessage,
      ...(reply.collaborationMessages ?? []),
    ].find((message) => message?.approval?.status === "pending") ?? null
  );
}
