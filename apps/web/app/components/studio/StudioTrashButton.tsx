"use client";

import { useState, type MouseEvent } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteStudioCampaign, deleteStudioProject } from "@/lib/api/studio";
import { useLanguage } from "../providers/language-context";

const buttonClassName =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

export function DeleteStudioProjectButton({
  projectId,
  title,
  creativeCount,
  onDeleted,
}: {
  projectId: string;
  title: string;
  creativeCount?: number;
  onDeleted?: () => void;
}) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);

  async function remove(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (busy) return;
    const detail =
      creativeCount && creativeCount > 0
        ? `${creativeCount} ${t("creatives and all project data will be permanently deleted.")}`
        : t(
            "All project conversations, canvases, images, and creatives will be permanently deleted.",
          );
    if (!window.confirm(`${t("Delete project")} “${title}”?\n\n${detail}`))
      return;

    setBusy(true);
    try {
      const result = await deleteStudioProject(projectId);
      if (result.warning) toast.warning(t(result.warning));
      else toast.success(t("Project deleted"));
      window.dispatchEvent(new Event("studio-campaigns-changed"));
      onDeleted?.();
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : t("Could not delete the project"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      aria-label={`${t("Delete project")} ${title}`}
      title={t("Delete project")}
      disabled={busy}
      onClick={(event) => void remove(event)}
      className={buttonClassName}
    >
      {busy ? (
        <LoaderCircle size={16} aria-hidden="true" className="animate-spin" />
      ) : (
        <Trash2 size={16} aria-hidden="true" />
      )}
    </button>
  );
}

export function DeleteStudioCampaignButton({
  campaignId,
  title,
  projectCount,
  onDeleted,
}: {
  campaignId: string;
  title: string;
  projectCount: number;
  onDeleted?: () => void;
}) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);

  async function remove(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (busy) return;
    const detail =
      projectCount > 0
        ? `${projectCount} ${t("projects will be moved to Unfiled projects; their work will be kept.")}`
        : t("This campaign folder will be permanently deleted.");
    if (!window.confirm(`${t("Delete campaign")} “${title}”?\n\n${detail}`))
      return;

    setBusy(true);
    try {
      await deleteStudioCampaign(campaignId);
      toast.success(t("Campaign deleted"));
      window.dispatchEvent(new Event("studio-campaigns-changed"));
      onDeleted?.();
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : t("Could not delete the campaign"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      aria-label={`${t("Delete campaign")} ${title}`}
      title={t("Delete campaign")}
      disabled={busy}
      onClick={(event) => void remove(event)}
      className={buttonClassName}
    >
      {busy ? (
        <LoaderCircle size={16} aria-hidden="true" className="animate-spin" />
      ) : (
        <Trash2 size={16} aria-hidden="true" />
      )}
    </button>
  );
}
