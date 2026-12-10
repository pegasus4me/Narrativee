"use client";

import { useLanguage } from "../providers/language-context";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  MorphPopover,
  MorphPopoverTrigger,
  MorphPopoverContent,
} from "@/components/motion/popover-morph";
import {
  ageRangeOptions,
  selectedAgeRanges,
  toggleAgeRange,
} from "@/lib/age-ranges";

export default function AgeRangeSelect({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const selected = selectedAgeRanges(value);
  const summary = selected.length ? selected.map(t).join(", ") : t("All ages");
  return (
    <div className="text-sm font-medium">
      <span>{t("Age ranges")}</span>
      <MorphPopover
        open={open && !disabled}
        onOpenChange={setOpen}
        className="mt-2 w-full"
      >
        <MorphPopoverTrigger>
          <button
            type="button"
            aria-label={t("Age ranges")}
            disabled={disabled}
            className="flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-border bg-background dark:border-transparent dark:bg-[#1e1f23] px-3 text-sm font-normal focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
          >
            <span className="truncate" title={summary}>
              {summary}
            </span>
            <ChevronDown size={14} aria-hidden="true" className="shrink-0" />
          </button>
        </MorphPopoverTrigger>
        <MorphPopoverContent className="w-52 p-2">
          <fieldset disabled={disabled}>
            <legend className="px-2 py-1 text-xs text-muted-foreground">
              {t("Choose one or more age ranges.")}
            </legend>
            <label className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm font-normal hover:bg-muted">
              <input
                type="checkbox"
                checked={!selected.length}
                onChange={() => onChange("All ages")}
              />
              {t("All ages")}
            </label>
            {ageRangeOptions.map((range) => (
              <label
                key={range}
                className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm font-normal hover:bg-muted"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(range)}
                  onChange={() => onChange(toggleAgeRange(value, range))}
                />
                {t(range)}
              </label>
            ))}
          </fieldset>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-2 w-full rounded-md bg-muted px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            {t("Done")}
          </button>
        </MorphPopoverContent>
      </MorphPopover>
    </div>
  );
}
