import { z } from "zod";
import type { VoiceKind } from "./product-research.types";

const JEV_URL = "https://api.typesafe.ai/v1/systemone";
const JEV_MODEL = "jev-1.14.0";
// Jev answers 429 or 529 when busy; anything else is a real failure.
const RETRY_STATUSES = new Set([429, 529]);
const MAX_ATTEMPTS = 3;
const RETRY_BASE_MS = 500;

/** How Jev read one quote: whether a strategist can use it, and what it expresses. */
export interface VoiceReading {
  /** 0 to 1: how likely the quote is a buyer's own experience, need or doubt. */
  readonly useful: number;
  readonly kind: VoiceKind;
  readonly confidence: number;
}

/** Reads one quote; product research drops the useless and tags the rest. */
export type VoiceClassifier = (text: string) => Promise<VoiceReading>;

// Tuned on real reviews and comments: doubts about price, proof, safety and billing scored too low with a narrower wording.
const QUESTIONS = {
  useful: {
    type: "noul",
    instructions:
      "The message is a shopper's own experience, need, complaint, doubt or reason to buy or not buy the product or its category. Doubts that it works or is worth the price, safety worries, and complaints about billing, subscriptions or delivery count. Requests for reviews of other brands, thanks to a creator, jokes, greetings and bare facts do not.",
  },
  kind: {
    type: "choice",
    instructions:
      "What does this shopper's message mainly express about the product or buying it?",
    criteria: {
      pain: "A problem they had: it did not work, made things worse, arrived damaged, delivery or billing went wrong",
      desire:
        "Something they want or love about it: the result they hoped for, a problem it finally solved",
      objection:
        "A reason they doubt or would not buy: too expensive, not proven, unsafe, wrong for them",
      trigger:
        "What makes or would make them try it now: a discount, a smaller or different use, a recommendation",
      other: "None of these",
    },
  },
} as const;

const answerSchema = z.object({
  answers: z.object({
    useful: z.object({ noul: z.number().min(0).max(1) }),
    kind: z.object({
      choice: z.enum(["pain", "desire", "objection", "trigger", "other"]),
      confidence: z.number().min(0).max(1),
    }),
  }),
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A classifier that asks Jev, or null when the server has no JEV_API_KEY. */
export function jevClassifier(): VoiceClassifier | null {
  const key = process.env.JEV_API_KEY;
  if (!key) return null;
  return async (text) => {
    for (let attempt = 1; ; attempt += 1) {
      const response = await fetch(JEV_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: JEV_MODEL,
          state: text,
          questions: QUESTIONS,
        }),
      });
      if (RETRY_STATUSES.has(response.status) && attempt < MAX_ATTEMPTS) {
        await wait(RETRY_BASE_MS * 2 ** attempt);
        continue;
      }
      if (!response.ok) throw new Error(`Jev answered ${response.status}.`);
      const { answers } = answerSchema.parse(await response.json());
      return {
        useful: answers.useful.noul,
        kind: answers.kind.choice,
        confidence: answers.kind.confidence,
      };
    }
  };
}
