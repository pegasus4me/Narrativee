"use client";

import { useId } from "react";
import { Plus, X } from "lucide-react";
import {
  addTargetSegment,
  readTargetSegments,
  targetSegmentExample,
} from "@/lib/target-segments";
import { useLanguage } from "../providers/language-context";

export default function TargetSegmentsInput({
  value,
  draft,
  onChange,
  onDraftChange,
  disabled,
  customerCategory,
  suggestions = [],
}: {
  value: string;
  draft: string;
  onChange: (value: string) => void;
  onDraftChange: (value: string) => void;
  disabled: boolean;
  customerCategory?: string;
  /** Audience groups inferred from the website scan, offered as one-tap adds. */
  suggestions?: readonly string[];
}) {
  const { t } = useLanguage();
  const id = useId();
  const segments = readTargetSegments(value);
  const example = t(targetSegmentExample(customerCategory));
  const remaining = Math.max(
    0,
    4000 - value.length - (segments.length ? 1 : 0),
  );
  const openSuggestions = suggestions.filter(
    (suggestion) =>
      !segments.some(
        (segment) => segment.toLowerCase() === suggestion.toLowerCase(),
      ),
  );
  function addSegment(text = draft) {
    const next = addTargetSegment(value, text);
    if (!text.trim() || next.length > 4000) return;
    onChange(next);
    if (text === draft) onDraftChange("");
  }
  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 space-y-2 disabled:opacity-50"
    >
      <label htmlFor={id} className="text-sm font-medium">
        {t("Who do you want to reach?")}
      </label>
      <p id={`${id}-help`} className="text-sm text-muted-foreground">
        {t(
          "Describe a type of customer and what they need. A short sentence is enough.",
        )}
      </p>
      {/* Website suggestions already show what a good answer looks like. */}
      {openSuggestions.length === 0 && (
        <p id={`${id}-example`} className="text-sm text-muted-foreground">
          {t("For example:")}{" "}
          <span className="text-foreground">“{example}”</span>
        </p>
      )}
      {openSuggestions.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {t("Suggested from your website:")}
          </p>
          <ul className="flex flex-wrap gap-2">
            {openSuggestions.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  aria-label={`${t("Add segment")}: ${suggestion}`}
                  onClick={() => addSegment(suggestion)}
                  className="flex max-w-full items-center gap-2 rounded-lg border border-dashed border-border px-3 py-1.5 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Plus size={14} aria-hidden="true" className="shrink-0" />
                  <span className="min-w-0 break-words">{suggestion}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {segments.length > 0 && (
        <ul
          aria-label={t("Selected target segments")}
          className="flex flex-wrap gap-2"
        >
          {segments.map((segment, index) => (
            <li
              key={`${index}-${segment}`}
              className="flex max-w-full items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-sm"
            >
              <span className="min-w-0 break-words">{segment}</span>
              <button
                type="button"
                aria-label={`${t("Remove segment")}: ${segment}`}
                onClick={() =>
                  onChange(
                    segments
                      .filter((_, position) => position !== index)
                      .join("\n"),
                  )
                }
                className="shrink-0 rounded p-1 text-muted-foreground hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-2 rounded-xl border border-border bg-background dark:border-transparent dark:bg-[#1e1f23] px-3 focus-within:border-foreground dark:focus-within:border-zinc-600">
        <input
          id={id}
          aria-label={t("Who do you want to reach?")}
          aria-describedby={`${id}-help ${openSuggestions.length === 0 ? `${id}-example ` : ""}${id}-hint`}
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              addSegment();
            }
          }}
          maxLength={remaining}
          placeholder={t("Type a customer group…")}
          className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
        <button
          type="button"
          aria-label={t("Add segment")}
          disabled={!draft.trim()}
          onClick={() => addSegment()}
          className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
        >
          <Plus size={16} aria-hidden="true" />
        </button>
      </div>
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        {t("Press Enter or + to add another group. Use × to remove one.")}
      </p>
    </fieldset>
  );
}
