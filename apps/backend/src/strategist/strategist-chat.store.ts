import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "../auth/auth";
import {
  brandProduct,
  strategistMessage,
  strategistProposal,
} from "../auth/schema/schema";
import type { ChatReply } from "./strategist-chat";
import { proposalColumns, toProposal } from "./strategist.store";
import type { StrategistMessage } from "./strategist.types";

/** Messages the home shows; the conversation scrolls back no further. */
const LISTED_MESSAGES = 40;

/** The newest messages of the brand's conversation, oldest first, each with the test it proposed. */
export async function listChat(
  brandId: string,
  limit = LISTED_MESSAGES,
): Promise<StrategistMessage[]> {
  const rows = await db
    .select()
    .from(strategistMessage)
    .where(eq(strategistMessage.brandId, brandId))
    .orderBy(desc(strategistMessage.createdAt), desc(strategistMessage.id))
    .limit(limit);
  const proposalIds = rows.flatMap(({ proposalId }) => (proposalId ? [proposalId] : []));
  const proposals = proposalIds.length
    ? await db
        .select(proposalColumns)
        .from(strategistProposal)
        .leftJoin(brandProduct, eq(brandProduct.id, strategistProposal.productId))
        .where(inArray(strategistProposal.id, proposalIds))
    : [];
  const byId = new Map(proposals.map((row) => [row.id, toProposal(row)]));
  return rows.reverse().map(({ id, role, content, choices, proposalId, createdAt }) => ({
    id,
    role,
    content,
    choices,
    proposal: (proposalId && byId.get(proposalId)) || null,
    createdAt: createdAt.toISOString(),
  }));
}

/**
 * Saves the team's message and the strategist's reply together. A proposed test joins the waiting
 * proposals; it replaces the conversation's earlier test when that one is still waiting.
 */
export async function saveChatTurn(
  brandId: string,
  text: string,
  reply: ChatReply,
  replacesProposalId: string | null,
): Promise<void> {
  await db.transaction(async (transaction) => {
    await transaction.insert(strategistMessage).values({ brandId, role: "brand", content: text });
    let proposalId: string | null = null;
    if (reply.proposal) {
      const [created] = await transaction
        .insert(strategistProposal)
        .values({ brandId, ...reply.proposal, evidence: [...reply.proposal.evidence] })
        .returning({ id: strategistProposal.id });
      proposalId = created!.id;
      if (replacesProposalId)
        await transaction
          .update(strategistProposal)
          .set({ status: "dismissed", decidedAt: new Date() })
          .where(
            and(
              eq(strategistProposal.id, replacesProposalId),
              eq(strategistProposal.brandId, brandId),
              eq(strategistProposal.status, "open"),
            ),
          );
    }
    // Saved a moment after the team's message, so the order holds even within one clock tick.
    await transaction.insert(strategistMessage).values({
      brandId,
      role: "strategist",
      content: reply.message,
      choices: [...reply.choices],
      proposalId,
      createdAt: new Date(Date.now() + 1),
    });
  });
}
