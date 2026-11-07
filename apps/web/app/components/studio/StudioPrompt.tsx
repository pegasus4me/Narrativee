"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowUp, X } from "lucide-react";
import { steerCreativeHarness } from "@/lib/api/harness";
import { projectImageUrl } from "@/lib/api/studio-canvas";
import { splitCreativeName } from "@/lib/creative-name";
import { reviseCreative } from "@/lib/revise-creative";
import type { StudioCreativeSummary } from "@/lib/api/studio";
import { useLanguage } from "../providers/language-context";

// Matches the API's limit on one direction.
const MAX_DIRECTION_CHARS = 1000;

/** The Studio prompt: each message steers the research run of this creative. */
export default function StudioPrompt({
  projectId,
  onSent,
  retouch,
  onRetouched,
  onClearRetouch,
}: {
  projectId: string;
  /** Called once the API accepted the direction, so the feed can reload the run. */
  onSent: () => void;
  /** The picked creative: while set, a message retouches that image instead of steering the research. */
  retouch?: StudioCreativeSummary | null;
  onRetouched: () => void;
  onClearRetouch: () => void;
}): React.ReactNode {
  const { t } = useLanguage();
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canSend = Boolean(text.trim()) && !isSending;

  async function send(event?: FormEvent) {
    event?.preventDefault();
    if (!canSend) return;
    setIsSending(true);
    setError(null);
    try {
      if (retouch) {
        await reviseCreative(retouch, text.trim());
        setText("");
        onRetouched();
      } else {
        await steerCreativeHarness(projectId, text.trim());
        setText("");
        onSent();
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Could not send your direction"),
      );
    } finally {
      setIsSending(false);
    }
  }

  function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key !== "Enter" ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    )
      return;
    event.preventDefault();
    void send();
  }

  return (
    <form onSubmit={(event) => void send(event)} className="space-y-2">
      {retouch && (
        <div className="flex items-center gap-2 rounded-xl bg-muted px-2 py-1.5">
          <img
            src={projectImageUrl(retouch.projectId, retouch.assetId)}
            alt=""
            crossOrigin="use-credentials"
            className="size-9 rounded object-cover"
          />
          <span className="min-w-0 flex-1 truncate text-xs">
            {t("Retouching:")} {splitCreativeName(retouch.name).title}
            {isSending && ` · ${t("Retouching, this takes a few minutes…")}`}
          </span>
          <button
            type="button"
            disabled={isSending}
            onClick={onClearRetouch}
            aria-label={t("Back to steering the research")}
            className="rounded p-1 hover:bg-background disabled:opacity-40"
          >
            <X size={14} />
          </button>
        </div>
      )}
      <div className="flex items-end gap-2 rounded-2xl border border-border bg-background p-2 shadow-sm">
        <label htmlFor="studio-prompt" className="sr-only">
          {t("Direction for the agents")}
        </label>
        <textarea
          id="studio-prompt"
          rows={2}
          maxLength={MAX_DIRECTION_CHARS}
          value={text}
          disabled={isSending}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={sendOnEnter}
          className="max-h-40 min-h-12 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label={t(isSending ? "Sending…" : "Send direction")}
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"
        >
          <ArrowUp size={16} />
        </button>
      </div>
      {error && (
        <p role="alert" className="px-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
