"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  listStudioCampaigns,
  listStudioProjects,
  type StudioCampaign,
  type StudioChat,
} from "@/lib/api/studio";
import { sortByRecentActivity } from "@/lib/sort-by-recent-activity";
import { useLanguage } from "../providers/language-context";

/** The brand's campaigns in the sidebar, one row each, most recent first; a campaign's rounds live on its page. */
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
  const visible = campaigns.filter(
    (campaign) =>
      campaign.title.toLowerCase().includes(search) ||
      projects.some(
        (project) =>
          project.campaignId === campaign.id &&
          project.title.toLowerCase().includes(search),
      ),
  );

  return (
    <div className="sidebar-copy mx-2 space-y-0.5">
      {visible.map((campaign) => {
        const rounds = projects.filter(
          (project) => project.campaignId === campaign.id,
        );
        const href = `/workspace/campaigns/${campaign.id}`;
        const isActive = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={campaign.id}
            href={href}
            aria-current={isActive ? "page" : undefined}
            title={campaign.title}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-2 hover:bg-hover-2 ${isActive ? "bg-hover-2 text-ink" : ""}`}
          >
            <span className="min-w-0 flex-1 truncate">{campaign.title}</span>
            {rounds.some((project) => project.workflowEnabled) && (
              <span
                role="status"
                aria-label={t("Workflow active")}
                title={t("Workflow active")}
                className="size-1.5 shrink-0 rounded-full bg-[#FF00C8]"
              />
            )}
          </Link>
        );
      })}
      {visible.length === 0 && (
        <p className="px-4 py-2 text-xs text-ink-3">
          {t(search ? "No campaigns found" : "No campaigns yet")}
        </p>
      )}
    </div>
  );
}
