"use client";

import { useState } from "react";
import { Pencil, Target } from "lucide-react";
import {
  campaignGoals,
  setCampaignGoal,
  type StudioCampaign,
  type CampaignGoal,
} from "@/lib/api/studio";
import { useLanguage } from "../providers/language-context";
import { GOAL_ICONS } from "./campaign-goal-icons";
import CampaignContextFields from "./CampaignContextFields";
import CampaignContextSummary from "./CampaignContextSummary";
import type { CampaignContext } from "@/lib/api/studio";
import CampaignGoalPicker from "./CampaignGoalPicker";

export default function CampaignGoalSettings({
  campaign,
}: {
  campaign: StudioCampaign;
}) {
  const { t } = useLanguage();
  const [editing, setEditing] = useState(!campaign.goal);
  const [goal, setGoal] = useState<CampaignGoal | null>(campaign.goal);
  const [context, setContext] = useState<CampaignContext>(
    campaign.context ?? {},
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!goal || busy) return;
    setBusy(true);
    setError(null);
    try {
      await setCampaignGoal(campaign.id, goal, context);
      setEditing(false);
      window.dispatchEvent(new Event("studio-campaigns-changed"));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Could not save the campaign objective"),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-label={t("Campaign objective")} className="py-1">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{t("Campaign objective")}</h2>
        {campaign.goal && (
          <button
            type="button"
            disabled={busy}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => {
              setGoal(campaign.goal);
              setContext(campaign.context ?? {});
              setEditing(!editing);
            }}
          >
            {!editing && <Pencil size={14} aria-hidden="true" />}
            {t(editing ? "Cancel" : "Change objective")}
          </button>
        )}
      </div>
      {editing && (
        <p className="mt-1 text-sm text-muted-foreground">
          {t("Every creative in this folder works towards this objective.")}
        </p>
      )}
      {editing ? (
        <form onSubmit={save} className="mt-4 space-y-4">
          <CampaignGoalPicker value={goal} onChange={setGoal} disabled={busy} />
          <CampaignContextFields
            value={context}
            onChange={setContext}
            disabled={busy}
          />
          <button
            disabled={busy || !goal}
            className="rounded-lg bg-foreground px-4 py-2 text-sm text-background disabled:opacity-40"
          >
            {t(busy ? "Saving…" : "Save objective")}
          </button>
        </form>
      ) : (
        <div>
          <GoalHeadline goal={campaign.goal} />
          <CampaignContextSummary context={campaign.context ?? {}} />
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}

function GoalHeadline({ goal }: { goal: CampaignGoal | null }) {
  const { t } = useLanguage();
  const option = campaignGoals.find((item) => item.id === goal);
  const Icon = goal ? GOAL_ICONS[goal] : Target;
  return (
    <div className="mt-3 flex items-center gap-3">
      <Icon
        size={22}
        strokeWidth={1.75}
        aria-hidden="true"
        className="shrink-0 text-foreground"
      />
      <div className="min-w-0">
        <p className="text-sm font-semibold">{t(option?.label ?? "Not set")}</p>
        {option && (
          <p className="text-xs text-muted-foreground">
            {t(option.description)}
          </p>
        )}
      </div>
    </div>
  );
}
