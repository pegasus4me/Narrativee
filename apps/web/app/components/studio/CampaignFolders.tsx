"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Folder, FolderOpen } from "lucide-react";
import {
  listStudioCampaigns,
  listStudioProjects,
  type StudioCampaign,
  type StudioChat,
} from "@/lib/api/studio";
import { sortByRecentActivity } from "@/lib/sort-by-recent-activity";
import { useLanguage } from "../providers/language-context";
import CampaignWorkflowControl from "./CampaignWorkflowControl";
import { LoaderCircle } from "lucide-react";
import CampaignNewCreativeButton from "./CampaignNewCreativeButton";
import CampaignPlatformLogo from "./CampaignPlatformLogo";

export default function CampaignFolders({
  brandId,
  query,
}: {
  brandId: string;
  query: string;
}) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const [campaigns, setCampaigns] = useState<StudioCampaign[]>([]);
  const [projects, setProjects] = useState<StudioChat[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const refresh = () => setRevision((value) => value + 1);
    window.addEventListener("studio-campaigns-changed", refresh);
    return () =>
      window.removeEventListener("studio-campaigns-changed", refresh);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setCampaigns([]);
    setProjects([]);
    setLoading(true);
    setError(null);
    Promise.all([
      listStudioCampaigns(brandId, controller.signal),
      listStudioProjects(brandId, controller.signal),
    ])
      .then(([folders, chats]) => {
        if (controller.signal.aborted) return;
        const sorted = sortByRecentActivity(folders, chats);
        setCampaigns(sorted.campaigns);
        setProjects(sorted.projects);
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          cause instanceof Error
            ? cause.message
            : t("Could not load campaigns"),
        );
        setLoading(false);
      });
    return () => controller.abort();
  }, [brandId, pathname, revision, t]);

  if (loading)
    return (
      <p role="status" className="sidebar-copy px-6 py-2 text-xs text-ink-3">
        {t("Loading campaigns…")}
      </p>
    );
  if (error)
    return (
      <div className="sidebar-copy px-6 py-2 text-xs">
        <p role="alert" className="text-red-600">
          {error}
        </p>
        <button
          type="button"
          onClick={() => setRevision((value) => value + 1)}
          className="mt-1 underline"
        >
          {t("Try again")}
        </button>
      </div>
    );

  const search = query.trim().toLowerCase();
  const visibleGroups = campaigns.filter(
    (group) =>
      group.title.toLowerCase().includes(search) ||
      projects.some(
        (project) =>
          project.campaignId === group.id &&
          project.title.toLowerCase().includes(search),
      ),
  );

  return (
    <div className="sidebar-copy mx-2 space-y-1 ">
      {visibleGroups.map((group) => {
        const children = projects.filter(
          (project) => project.campaignId === group.id,
        );
        const active = pathname === `/workspace/campaigns/${group.id}`;
        return (
          <details
            key={`${group.id}:${search}`}
            open={search ? true : undefined}
            className="group/folder"
          >
            <summary
              className={`flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2 pr-11 text-sm text-ink-2 hover:bg-hover-2 ${active ? "bg-hover-2" : ""}`}
            >
              <ChevronRight
                size={13}
                className="shrink-0 transition-transform group-open/folder:rotate-90"
              />
              {active ? (
                <FolderOpen size={16} className="shrink-0" />
              ) : (
                <Folder size={16} className="shrink-0" />
              )}
              <Link
                href={`/workspace/campaigns/${group.id}`}
                className="min-w-0 flex-1 truncate font-medium"
                title={group.title}
              >
                {group.title}
              </Link>
              <CampaignPlatformLogo platforms={group.context?.platforms} />
              {children.some((project) => project.workflowEnabled) && (
                <span
                  role="status"
                  aria-label={t("Workflow active")}
                  title={t("Workflow active")}
                >
                  <LoaderCircle
                    size={14}
                    aria-hidden="true"
                    className="animate-spin text-emerald-700"
                  />
                </span>
              )}
              <span className="text-xs text-ink-3">{children.length}</span>
            </summary>
            <div className="ml-7 border-l border-line pl-2">
              {children
                .filter(
                  (project) =>
                    !search ||
                    group.title.toLowerCase().includes(search) ||
                    project.title.toLowerCase().includes(search),
                )
                .map((project) => (
                  <div key={project.id} className="flex items-center gap-1">
                    <Link
                      href={`/workspace/campaigns/${group.id}/creatives/${project.id}`}
                      className="min-w-0 flex-1 truncate rounded-md px-2 py-2 text-sm text-ink-2 hover:bg-hover-2"
                      title={project.title}
                    >
                      {project.title}
                    </Link>
                    {project.kind !== "discovery" && (
                      <CampaignWorkflowControl
                        projectId={project.id}
                        enabled={project.workflowEnabled}
                        compact
                      />
                    )}
                  </div>
                ))}
              {children.length === 0 && (
                <p className="px-2 py-2 text-xs text-ink-3">
                  {t("No projects yet")}
                </p>
              )}
              <CampaignNewCreativeButton
                brandId={brandId}
                campaignId={group.id}
              />
            </div>
          </details>
        );
      })}
      {visibleGroups.length === 0 && (
        <p className="px-4 py-2 text-xs text-ink-3">
          {t(search ? "No campaigns found" : "No campaigns yet")}
        </p>
      )}
    </div>
  );
}
