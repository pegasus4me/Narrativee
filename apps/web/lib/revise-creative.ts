import {
  streamStudioApproval,
  streamStudioCreatorMessage,
  type StudioCreativeSummary,
} from "@/lib/api/studio";
import { pendingProposal } from "@/lib/studio-pending-proposal";

// Long enough for a clarifying question from the team.
const MAX_TEAM_REPLY_CHARS = 400;

/**
 * Retouches one generated creative from a chat instruction: the creative team edits that image,
 * keeps its size, and the revision is approved at once because the user just asked for it.
 */
export async function reviseCreative(
  creative: StudioCreativeSummary,
  instruction: string,
): Promise<void> {
  const reply = await streamStudioCreatorMessage(
    creative.projectId,
    instruction,
    () => undefined,
    () => undefined,
    "team",
    undefined,
    [
      {
        platform: "general",
        formatId: "custom",
        width: creative.width,
        height: creative.height,
      },
    ],
    { referenceIds: [], editAssetId: creative.assetId },
  );
  const proposal = pendingProposal(reply);
  if (!proposal)
    throw new Error(
      reply.assistantMessage.content.slice(0, MAX_TEAM_REPLY_CHARS),
    );
  await streamStudioApproval(
    creative.projectId,
    proposal.id,
    "approve",
    "",
    () => undefined,
    () => undefined,
    () => undefined,
  );
}
