"use client";

import { useEffect, useRef } from "react";
import { LoaderCircle } from "lucide-react";
import type { StrategistMessage } from "@/lib/api/strategist";
import { useLanguage } from "../providers/language-context";
import { PANEL_SCROLL_ATTRIBUTE } from "../studio/StudioPanel";
import ProposalCard from "./ProposalCard";
import { splitCommand } from "./strategist-commands";

interface StrategistChatProps {
  readonly messages: readonly StrategistMessage[];
  readonly isReplying: boolean;
  readonly busyProposalId: string | null;
  onStart(proposalId: string): void;
  onDismiss(proposalId: string): void;
  /** Sends a tapped answer as the team's reply. */
  onChoose(choice: string): void;
}

const SETTLED_LABELS = {
  started: "Test started",
  dismissed: "Set aside",
} as const;

/** The conversation with the strategist: the team's words, its replies, and the test it proposes when the idea is clear. */
export default function StrategistChat({
  messages,
  isReplying,
  busyProposalId,
  onStart,
  onDismiss,
  onChoose,
}: StrategistChatProps): React.ReactNode {
  const { t } = useLanguage();
  const listRef = useRef<HTMLOListElement>(null);
  // The newest words sit at the bottom, next to the prompt. Only the panel scrolls: scrollIntoView would also slide the page behind it.
  useEffect(() => {
    const area = listRef.current?.closest(`[${PANEL_SCROLL_ATTRIBUTE}]`);
    if (area) area.scrollTop = area.scrollHeight;
  }, [messages, isReplying]);
  if (!messages.length && !isReplying) return null;
  return (
    <ol
      ref={listRef}
      aria-label={t("Conversation with your strategist")}
      aria-live="polite"
      className="m-0 flex list-none flex-col gap-4 p-0"
    >
      {messages.map(({ proposal, choices, ...message }, index) => (
        <li
          key={message.id}
          className={
            message.role === "brand"
              ? "max-w-[85%] self-end rounded-2xl bg-muted px-3 py-2 text-sm text-foreground"
              : "flex flex-col gap-3 text-sm text-foreground"
          }
        >
          <MessageText content={message.content} />
          {/* Only the latest question can still be answered. */}
          {index === messages.length - 1 &&
            !isReplying &&
            choices.length > 0 && (
              <div
                role="group"
                aria-label={t("Quick answers")}
                className="flex flex-wrap gap-2"
              >
                {choices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => onChoose(choice)}
                    className="min-h-8 cursor-pointer rounded-full border border-border px-3 text-sm text-foreground transition-colors hover:border-[#FF00C8] hover:text-[#FF00C8]"
                  >
                    {choice}
                  </button>
                ))}
              </div>
            )}
          {proposal && (
            <ul aria-label={t("Proposed test")} className="m-0 list-none p-0">
              {proposal.status === "open" ? (
                <ProposalCard
                  proposal={proposal}
                  isBusy={busyProposalId === proposal.id}
                  isDisabled={busyProposalId !== null}
                  onStart={() => onStart(proposal.id)}
                  onDismiss={() => onDismiss(proposal.id)}
                />
              ) : (
                <li className="text-xs text-muted-foreground">
                  {proposal.title} · {t(SETTLED_LABELS[proposal.status])}
                </li>
              )}
            </ul>
          )}
        </li>
      ))}
      {isReplying && (
        <li
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
          {t("Your strategist is thinking…")}
        </li>
      )}
    </ol>
  );
}

/** A message's words, with the command it starts with set apart. */
function MessageText({ content }: { content: string }): React.ReactNode {
  const { command, rest } = splitCommand(content);
  return (
    <p className="m-0 whitespace-pre-wrap">
      {command && (
        <span className="font-semibold text-[#FF00C8]">{command}</span>
      )}
      {rest}
    </p>
  );
}
