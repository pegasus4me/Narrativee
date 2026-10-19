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
}: {
  value: string;
  draft: string;
  onChange: (value: string) => void;
  onDraftChange: (value: string) => void;
  disabled: boolean;
  customerCategory?: string;
}) {
  const { t } = useLanguage();
  const id = useId();
  const segments = readTargetSegments(value);
  const example = t(targetSegmentExample(customerCategory));
  const remaining = Math.max(
    0,
    4000 - value.length - (segments.length ? 1 : 0),
  );
  function addSegment() {
    const next = addTargetSegment(value, draft);
    if (!draft.trim() || next.length > 4000) return;
    onChange(next);
    onDraftChange("");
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
      <p id={`${id}-example`} className="text-sm text-muted-foreground">
        {t("For example:")} <span className="text-foreground">“{example}”</span>
      </p>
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
      <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 focus-within:border-foreground">
        <input
          id={id}
          aria-label={t("Who do you want to reach?")}
          aria-describedby={`${id}-help ${id}-example ${id}-hint`}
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
          onClick={addSegment}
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
