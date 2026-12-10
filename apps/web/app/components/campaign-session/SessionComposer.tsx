"use client";

import { useState } from "react";
import { ArrowUp } from "lucide-react";
import { useLanguage } from "../providers/language-context";

/** The one message box: it steers the round in progress. */
export default function SessionComposer({
  disabled,
  revises,
  onSend,
}: {
  disabled: boolean;
  /** The round is finished: sending replaces its angles, so the button says so. */
  revises: boolean;
  onSend: (text: string) => Promise<void>;
}): React.ReactNode {
  const { t } = useLanguage();
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  async function send(event: React.FormEvent) {
    event.preventDefault();
    const message = text.trim();
    if (!message || isSending) return;
    setIsSending(true);
    try {
      await onSend(message);
      setText("");
    } finally {
      setIsSending(false);
    }
  }
  return (
    <form
      onSubmit={(event) => void send(event)}
      className="flex items-center gap-2 rounded-2xl bg-muted p-1.5 pl-4"
    >
      <input
        value={text}
        onChange={(event) => setText(event.target.value)}
        disabled={disabled}
        aria-label={t("Steer your strategist")}
        placeholder={
          revises
            ? t("Revise the angles… “drop the price angle”")
            : t("Steer your strategist… “skip the price angle”")
        }
        className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground disabled:opacity-50"
      />
      <button
        type="submit"
        aria-label={revises ? t("Revise") : t("Send")}
        disabled={disabled || isSending || !text.trim()}
        className="flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg bg-[#FF00C8] px-2 text-sm font-medium text-white disabled:cursor-not-allowed"
      >
        {revises ? t("Revise") : <ArrowUp size={16} />}
      </button>
    </form>
  );
}
