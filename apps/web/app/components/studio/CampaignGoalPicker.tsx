"use client";

import { campaignGoals, type CampaignGoal } from "@/lib/api/studio";
import { useLanguage } from "../providers/language-context";

export default function CampaignGoalPicker({
  value,
  onChange,
  disabled = false,
}: {
  value: CampaignGoal | null;
  onChange: (value: CampaignGoal) => void;
  disabled?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm font-medium">
        {t("What should this campaign achieve?")}
      </legend>
      {campaignGoals.map((goal) => (
        <label
          key={goal.id}
          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 dark:border-transparent ${value === goal.id ? "border-foreground bg-muted dark:bg-white/10" : "border-border dark:bg-white/[0.04]"}`}
        >
          <input
            type="radio"
            name="campaign-goal"
            value={goal.id}
            checked={value === goal.id}
            onChange={() => onChange(goal.id)}
            required
            className="mt-1"
          />
          <span>
            <span className="block text-sm font-medium">{t(goal.label)}</span>
            <span className="block text-xs text-muted-foreground">
              {t(goal.description)}
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
