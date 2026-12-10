import { meteredOpenAI } from "../usage/openai";
import { billable } from "../usage/operations";
import {
  CHAT_HISTORY,
  askForReply,
  checkReply,
  type RawReply,
} from "./strategist-chat";
import { listChat, saveChatTurn } from "./strategist-chat.store";
import type { ReviewMaterials } from "./strategist-review";
import { loadReviewMaterials } from "./strategist.store";
import type { StrategistMessage } from "./strategist.types";

/** What one turn touches outside itself; the model and the store in production, fakes in tests. */
export interface ChatDependencies {
  loadMaterials(): Promise<ReviewMaterials | null>;
  loadHistory(): Promise<StrategistMessage[]>;
  ask(materials: ReviewMaterials, history: readonly StrategistMessage[], text: string): Promise<RawReply>;
  save(text: string, reply: ReturnType<typeof checkReply>, replacesProposalId: string | null): Promise<void>;
}

/** The test the conversation proposed last, while it still waits on the team; a new one replaces it. */
export function waitingChatProposal(history: readonly StrategistMessage[]): string | null {
  const last = [...history].reverse().find(({ proposal }) => proposal);
  return last?.proposal?.status === "open" ? last.proposal.id : null;
}

/** One conversation turn: the strategist reads the brand and the conversation, replies, and may propose a test. False when the brand is gone. */
export async function chatTurn(text: string, deps: ChatDependencies): Promise<boolean> {
  const materials = await deps.loadMaterials();
  if (!materials) return false;
  const history = await deps.loadHistory();
  const reply = checkReply(await deps.ask(materials, history, text), materials);
  await deps.save(text, reply, reply.proposal ? waitingChatProposal(history) : null);
  return true;
}

export class StrategistUnavailableError extends Error {}

/** The team's message to its strategist, billed to the owner; returns the conversation after the reply, or null when the brand is not theirs. */
export async function chatWithStrategist(
  brandId: string,
  userId: string,
  text: string,
): Promise<StrategistMessage[] | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new StrategistUnavailableError("The strategist is not configured yet.");
  const model = process.env.OPENAI_MODEL ?? "gpt-5.6-luna";
  const client = meteredOpenAI({ apiKey });
  const replied = await billable(userId, "strategist_chat", () =>
    chatTurn(text, {
      loadMaterials: () => loadReviewMaterials(brandId, userId),
      loadHistory: () => listChat(brandId, CHAT_HISTORY),
      ask: (materials, history, message) => askForReply(client, model, materials, history, message),
      save: (message, reply, replaces) => saveChatTurn(brandId, message, reply, replaces),
    }),
  );
  return replied ? listChat(brandId) : null;
}
