import { meteredOpenAI } from "../../usage/openai";
import { billable } from "../../usage/operations";
import { listenToBrand } from "./brand-listening";
import {
  loadListenedBrand,
  pendingMentions,
  saveAnalysis,
  saveMentions,
} from "./brand-listening.store";
import type { ListeningResult } from "./brand-listening.types";
import { analyzeMentions } from "./mention-analysis";
import { tregListeningReader } from "./treg-listening";

const FAILED_BRAND: ListeningResult = { read: 0, added: 0, analyzed: 0, failed: 1 };

const HOUR_PREFIX = 13;
const MINUTE_PREFIX = 16;

/** The scheduled pass a run belongs to: one billed pass per brand per hour. */
export function listeningPass(at: Date = new Date()): string {
  return at.toISOString().slice(0, HOUR_PREFIX);
}

/** A pass started by turning monitoring on: each switch-on runs, but a quick off/on in the same minute is billed once. */
export function switchOnPass(at: Date = new Date()): string {
  return `switch:${at.toISOString().slice(0, MINUTE_PREFIX)}`;
}

/**
 * One listening pass for one brand, billed to its owner's credits.
 * Never throws: a failed brand reports `failed: 1` so callers can carry on.
 */
export async function listenForOwner(
  brandId: string,
  userId: string,
  pass: string = listeningPass(),
): Promise<ListeningResult> {
  const reader = tregListeningReader();
  const apiKey = process.env.OPENAI_API_KEY;
  if (!reader || !apiKey) return FAILED_BRAND;
  const model = process.env.OPENAI_MODEL ?? "gpt-5.6-luna";
  const client = meteredOpenAI({ apiKey });
  return billable(
    userId,
    "brand_listening",
    async () => {
      const listened = await loadListenedBrand(brandId);
      if (!listened) return FAILED_BRAND;
      return listenToBrand(listened, {
        reader,
        saveMentions: (mentions) => saveMentions(brandId, mentions),
        pendingMentions: (limit) => pendingMentions(brandId, limit),
        saveAnalysis,
        analyze: (mentions) =>
          analyzeMentions(client, model, listened.name, mentions),
      });
    },
    `brand-listening:${brandId}:${pass}`,
  ).catch((error: unknown) => {
    console.error("Brand listening failed", brandId, error);
    return FAILED_BRAND;
  });
}
