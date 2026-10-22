"use client";

import Link from "next/link";
import { Folder, ImageIcon } from "lucide-react";
import type {
  StudioCampaign,
  StudioChat,
  StudioCreativeSummary,
} from "@/lib/api/studio";
import { projectImageUrl } from "@/lib/api/studio-canvas";
import { useLanguage } from "../providers/language-context";
import CampaignWorkflowControl from "./CampaignWorkflowControl";
import { DeleteStudioProjectButton } from "./StudioTrashButton";

const PREVIEW_LIMIT = 4;

function ProjectPreview({
  creatives,
}: {
  creatives: readonly StudioCreativeSummary[];
}) {
  const { t } = useLanguage();
  // A full 2×2 or a pair; three images would leave a hole in the mosaic.
  const shown = creatives.slice(
    0,
    creatives.length >= PREVIEW_LIMIT
      ? PREVIEW_LIMIT
      : creatives.length >= 2
        ? 2
        : 1,
  );
  if (!shown.length)
    return (
      <div className="flex aspect-[16/10] flex-col items-center justify-center gap-1.5 rounded-xl bg-muted text-muted-foreground">
        <ImageIcon size={22} aria-hidden="true" />
        <span className="text-xs">{t("No creatives yet")}</span>
      </div>
    );
  return (
    <div
      className={`grid aspect-[16/10] gap-1 overflow-hidden rounded-xl bg-muted ${shown.length > 1 ? "grid-cols-2" : ""}`}
    >
      {shown.map((creative) => (
        <img
          key={creative.id}
          src={projectImageUrl(creative.projectId, creative.assetId)}
          alt=""
          loading="lazy"
          crossOrigin="use-credentials"
          className="size-full min-h-0 object-cover"
        />
      ))}
    </div>
  );
}

/** A campaign project: a creative mosaic, its title and count, and hover actions. */
export default function CampaignProjectCard({
  project,
  creatives,
  campaigns,
  isMoving,
  onMove,
  onDeleted,
}: {
  project: StudioChat;
  creatives: readonly StudioCreativeSummary[];
  campaigns: readonly StudioCampaign[];
  isMoving: boolean;
  onMove: (projectId: string, campaignId: string) => void;
  onDeleted: (projectId: string) => void;
}) {
  const { t } = useLanguage();
  const newestFirst = [...creatives].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const href = project.campaignId
    ? `/workspace/campaigns/${project.campaignId}/creatives/${project.id}`
    : `/workspace/studio/${project.id}`;
  const isEditable = project.kind !== "discovery";

  return (
    <article>
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ProjectPreview creatives={newestFirst} />
      </Link>
      <div className="mt-2.5 flex items-start justify-between gap-2 px-0.5">
        <Link
          href={href}
          className="min-w-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="block truncate text-sm font-semibold">
            {project.title}
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {creatives.length}{" "}
            {t(creatives.length === 1 ? "creative" : "creatives")}
          </span>
        </Link>
        {isEditable && (
          <div className="flex shrink-0 items-center gap-1">
            <CampaignWorkflowControl
              projectId={project.id}
              enabled={project.workflowEnabled}
              compact
            />
            <DeleteStudioProjectButton
              projectId={project.id}
              title={project.title}
              creativeCount={creatives.length}
              onDeleted={() => onDeleted(project.id)}
            />
          </div>
        )}
      </div>
      {isEditable && campaigns.length > 0 && (
        <label className="mt-1.5 flex items-center gap-1.5 px-0.5 text-xs text-muted-foreground">
          <Folder size={13} aria-hidden="true" className="shrink-0" />
          <select
            aria-label={`${t("Campaign for")} ${project.title}`}
            value={project.campaignId ?? ""}
            disabled={isMoving}
            onChange={(event) => onMove(project.id, event.target.value)}
            className="min-w-0 flex-1 cursor-pointer truncate bg-transparent py-0.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <option value="">{t("Unfiled projects")}</option>
            {campaigns.map((folder) => (
              <option key={folder.id} value={folder.id}>
                {folder.title}
              </option>
            ))}
          </select>
        </label>
      )}
    </article>
  );
}
