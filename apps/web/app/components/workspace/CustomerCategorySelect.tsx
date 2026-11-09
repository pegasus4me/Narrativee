"use client";

import { useLanguage } from "../providers/language-context";

// Offered only to brands that already saved one of these, so their saved choice still shows.
const LEGACY_PET_OPTIONS: readonly string[] = [
  "Dog owners",
  "Cat owners",
  "Dog and cat owners",
  "New puppy or kitten owners",
  "Owners of senior pets",
  "Health-focused pet parents",
];

const categoryGroups = [
  {
    label: "Demographics",
    options: [
      "Parents & families",
      "Students",
      "Working professionals",
      "Business owners & entrepreneurs",
    ],
  },
  {
    label: "Interests",
    options: [
      "Fitness & wellness",
      "Beauty & skincare",
      "Fashion & style",
      "Food & drink",
      "Home & garden",
      "Technology & gaming",
      "Travel & outdoor",
    ],
  },
  { label: "Behaviours", options: ["Online shoppers", "Frequent travellers"] },
] as const;

export default function CustomerCategorySelect({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const { t } = useLanguage();
  return (
    <label className="block text-sm font-medium">
      {t("Customer category")}
      <span className="mt-1 block text-sm font-normal text-muted-foreground">
        {t(
          "Choose the audience group you want to reach, then describe your specific segment below.",
        )}
      </span>
      <select
        aria-label={t("Customer category")}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-normal outline-none focus:border-foreground disabled:opacity-50 dark:border-transparent dark:bg-[#1e1f23] dark:text-white dark:focus:border-zinc-600"
      >
        <option value="" disabled>
          {t("Select a customer category")}
        </option>
        <option value="Broad audience">{t("Broad audience")}</option>
        {LEGACY_PET_OPTIONS.includes(value) && (
          <option value={value}>{t(value)}</option>
        )}
        {categoryGroups.map(({ label, options }) => (
          <optgroup key={label} label={t(label)}>
            {options.map((option) => (
              <option key={option} value={option}>
                {t(option)}
              </option>
            ))}
          </optgroup>
        ))}
        <option value="Other / custom audience">
          {t("Other / custom audience")}
        </option>
      </select>
    </label>
  );
}
