"use client";

import { useState, type MouseEvent } from "react";
import { CircleStop, LoaderCircle, Play } from "lucide-react";
import { toast } from "sonner";
import { setStudioProjectWorkflow } from "@/lib/api/studio";
import { useLanguage } from "@/app/components/providers/language-context";

export default function CampaignWorkflowControl({
  projectId,
  enabled,
  compact = false,
}: {
  projectId: string;
  enabled: boolean;
  compact?: boolean;
}) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const label = enabled ? t("Stop workflow") : t("Start workflow");

  async function toggleWorkflow(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (busy) return;

    setBusy(true);
    try {
      await setStudioProjectWorkflow(projectId, !enabled);
      window.dispatchEvent(new Event("studio-campaigns-changed"));
    } catch {
      toast.error(t("Could not update workflow"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={enabled}
      title={label}
      disabled={busy}
      onClick={toggleWorkflow}
      className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${compact ? "h-7 px-1.5" : "h-9 px-2 border border-border"}`}
    >
      {busy ? (
        <LoaderCircle size={compact ? 15 : 17} className="animate-spin" />
      ) : enabled ? (
        <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <LoaderCircle size={compact ? 15 : 17} className="animate-spin" />
          <CircleStop size={compact ? 14 : 16} />
        </span>
      ) : (
        <Play size={compact ? 15 : 17} />
      )}
    </button>
  );
}
