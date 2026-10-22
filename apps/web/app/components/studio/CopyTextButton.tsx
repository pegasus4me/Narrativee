"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useLanguage } from "../providers/language-context";

// Long enough to read, short enough not to linger after the next copy.
const COPIED_FEEDBACK_MS = 1500;

/** Copies one piece of ad text to the clipboard and confirms it briefly. */
export default function CopyTextButton({
  text,
  label,
}: {
  text: string;
  label: string;
}) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`${t("Copy")} ${t(label)}`}
      title={`${t("Copy")} ${t(label)}`}
      onClick={() =>
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
        })
      }
      className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}
