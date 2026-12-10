"use client";

import { useEffect, useState } from "react";
import {
  getStrategistChat,
  sendStrategistChat,
  type StrategistMessage,
  type StrategistProposal,
} from "@/lib/api/strategist";

interface StrategistChat {
  readonly messages: readonly StrategistMessage[];
  readonly isReplying: boolean;
  readonly error: string | null;
  /** Sends the team's words; false when the strategist could not answer, so the text can be kept. */
  send(text: string): Promise<boolean>;
  /** Marks a proposal in the conversation as started or set aside without reloading. */
  settle(proposalId: string, status: StrategistProposal["status"]): void;
}

/** The brand's conversation with its strategist: loads it, sends a message, and shows the team's words while the reply comes. */
export function useStrategistChat(brandId: string): StrategistChat {
  const [messages, setMessages] = useState<readonly StrategistMessage[]>([]);
  const [isReplying, setIsReplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getStrategistChat(brandId, controller.signal)
      .then(({ messages: loaded }) => {
        if (!controller.signal.aborted) setMessages(loaded);
      })
      // An empty conversation is a fine start; sending will say if the strategist is down.
      .catch(() => undefined);
    return () => controller.abort();
  }, [brandId]);

  async function send(text: string): Promise<boolean> {
    const content = text.trim();
    if (!content || isReplying) return false;
    const before = messages;
    setMessages([
      ...before,
      {
        id: "pending",
        role: "brand",
        content,
        choices: [],
        proposal: null,
        createdAt: new Date().toISOString(),
      },
    ]);
    setIsReplying(true);
    setError(null);
    try {
      setMessages((await sendStrategistChat(brandId, content)).messages);
      return true;
    } catch (cause) {
      setMessages(before);
      setError(
        cause instanceof Error
          ? cause.message
          : "Your strategist is unavailable. Please retry.",
      );
      return false;
    } finally {
      setIsReplying(false);
    }
  }

  return {
    messages,
    isReplying,
    error,
    send,
    settle: (proposalId, status) =>
      setMessages((current) =>
        current.map((message) =>
          message.proposal?.id === proposalId
            ? { ...message, proposal: { ...message.proposal, status } }
            : message,
        ),
      ),
  };
}
