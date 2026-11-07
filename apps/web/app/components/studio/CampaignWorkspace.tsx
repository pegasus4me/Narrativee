"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  Folder,
  LoaderCircle,
  Plus,
  Settings2,
} from "lucide-react";
import CampaignGoalSettings from "./CampaignGoalSettings";
import CampaignShareButton from "./CampaignShareButton";
import NewCampaignDialog from "@/app/components/studio/NewCampaignDialog";
import { useBrands } from "@/app/components/workspace/BrandProvider";
import { authClient } from "@/lib/auth-client";
import Button from "@/components/ui/button";
import {
  createStudioProject,
  listStudioCreatives,
  listStudioProjects,
  listStudioCampaigns,
  moveStudioProject,
  type StudioCampaign,
  type StudioChat,
  type StudioCreativeSummary,
} from "@/lib/api/studio";
import { StudioCreativeCard } from "@/app/components/studio/StudioCreativeCard";
import { useLanguage } from "@/app/components/providers/language-context";
import CampaignPlatformLogo from "./CampaignPlatformLogo";
import CampaignProjectCard from "./CampaignProjectCard";
import {
  GettingStartedChecklist,
  HomeBrandSummary,
  HomePerformanceOverview,
} from "@/app/components/home";
import { CreativePerformancePanel } from "./performance";
import { isDemoCampaign } from "./performance/mock-performance-report";
import { DeleteStudioCampaignButton } from "./StudioTrashButton";

type FormatFilter = "all" | "square" | "portrait" | "landscape";

export default function CampaignWorkspace({
  campaignId,
}: {
  campaignId?: string;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const firstName = session?.user.name?.trim().split(/\s+/)[0];
  const {
    active,
    loading: brandLoading,
    error: brandError,
    retry,
  } = useBrands();

  const [allCreatives, setCreatives] = useState<StudioCreativeSummary[]>([]);
  const [allProjects, setProjects] = useState<StudioChat[]>([]);
  const [campaigns, setCampaigns] = useState<StudioCampaign[]>([]);
  const [campaignDialogOpen, setCampaignDialogOpen] = useState(false);
  const [campaignSettingsOpen, setCampaignSettingsOpen] = useState(false);
  const [movingProject, setMovingProject] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [formatFilter, setFormatFilter] = useState<FormatFilter>("all");
  // Open until the user collapses it: the Download buttons and tracking code warning live in the gallery.
  const [galleryToggle, setGalleryToggle] = useState<boolean | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const refresh = () => setRevision((value) => value + 1);
    window.addEventListener("studio-campaigns-changed", refresh);
    return () =>
      window.removeEventListener("studio-campaigns-changed", refresh);
  }, []);

  useEffect(() => {
    if (brandLoading) return;
    setCreatives([]);
    setProjects([]);
    setCampaigns([]);
    if (!active?.id) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    Promise.all([
      listStudioCreatives(active.id, controller.signal),
      listStudioProjects(active.id, controller.signal),
      listStudioCampaigns(active.id, controller.signal),
    ])
      .then(([loadedCreatives, loadedProjects, loadedCampaigns]) => {
        if (controller.signal.aborted) return;
        setCreatives(loadedCreatives);
        // The API lists oldest first; Home shows the most recently edited work first.
        setProjects(
          [...loadedProjects].sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt),
          ),
        );
        setCampaigns(loadedCampaigns);
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setLoading(false);
        setError(
          cause instanceof Error ? cause.message : "Could not load campaigns",
        );
      });
    return () => controller.abort();
  }, [active?.id, brandLoading, campaignId, revision]);

  const campaign = campaigns.find((item) => item.id === campaignId);
  const projects = allProjects.filter((project) =>
    campaignId ? project.campaignId === campaignId : !project.campaignId,
  );
  const isGalleryOpen = galleryToggle ?? true;
  const projectIds = new Set(
    (campaignId ? projects : allProjects).map((project) => project.id),
  );
  const creatives = allCreatives.filter((creative) =>
    projectIds.has(creative.projectId),
  );

  async function moveProject(id: string, destination: string) {
    if (movingProject) return;
    setMovingProject(id);
    setError(null);
    try {
      const updated = await moveStudioProject(id, destination || null);
      setProjects((items) =>
        items.map((item) =>
          item.id === id ? { ...item, campaignId: updated.campaignId } : item,
        ),
      );
      window.dispatchEvent(new Event("studio-campaigns-changed"));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not move the project",
      );
    } finally {
      setMovingProject(null);
    }
  }

  function handleProjectDeleted(id: string) {
    setProjects((items) => items.filter((item) => item.id !== id));
    setCreatives((items) => items.filter((item) => item.projectId !== id));
  }

  function handleCampaignDeleted(id: string) {
    setCampaigns((items) => items.filter((item) => item.id !== id));
    setProjects((items) =>
      items.map((item) =>
        item.campaignId === id ? { ...item, campaignId: null } : item,
      ),
    );
    if (campaignId === id) router.replace("/workspace/campaigns");
  }

  const handleCreateNew = async () => {
    if (creating || !active?.id) return;
    if (!campaignId) {
      setCampaignDialogOpen(true);
      return;
    }
    if (!campaign) return;
    setCreating(true);
    setError(null);
    try {
      const project = await createStudioProject(
        active.id,
        campaignId,
        t("New creative"),
      );
      router.push(`/workspace/campaigns/${campaignId}/creatives/${project.id}`);
    } catch (cause) {
      setCreating(false);
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not create new creative project",
      );
    }
  };

  const handleOpenLatest = () => {
    const latest =
      (campaignId ? projects : allProjects).find(
        (p) => p.kind === "creation",
      ) ?? (campaignId ? projects : allProjects)[0];
    if (latest) {
      if (latest.campaignId) {
        router.push(
          `/workspace/campaigns/${latest.campaignId}/creatives/${latest.id}`,
        );
      } else {
        router.push(`/workspace/studio/${latest.id}`);
      }
    } else {
      void handleCreateNew();
    }
  };

  const filteredCreatives = useMemo(() => {
    return creatives.filter((item) => {
      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = item.name.toLowerCase().includes(query);
        const matchesProject = item.projectTitle.toLowerCase().includes(query);
        if (!matchesName && !matchesProject) return false;
      }

      // Format filter
      if (formatFilter === "square") {
        return (
          item.width === item.height ||
          item.formatId?.includes("square") ||
          item.name.includes("1080 × 1080")
        );
      }
      if (formatFilter === "portrait") {
        return (
          item.height > item.width ||
          item.formatId?.includes("portrait") ||
          item.name.includes("1080 × 1350")
        );
      }
      if (formatFilter === "landscape") {
        return (
          item.width > item.height ||
          item.formatId?.includes("landscape") ||
          item.name.includes("1200 × 628")
        );
      }

      return true;
    });
  }, [creatives, searchQuery, formatFilter]);

  const formatCounts = useMemo(() => {
    let square = 0;
    let portrait = 0;
    let landscape = 0;

    for (const item of creatives) {
      if (
        item.width === item.height ||
        item.formatId?.includes("square") ||
        item.name.includes("1080 × 1080")
      ) {
        square++;
      } else if (
        item.height > item.width ||
        item.formatId?.includes("portrait") ||
        item.name.includes("1080 × 1350")
      ) {
        portrait++;
      } else if (
        item.width > item.height ||
        item.formatId?.includes("landscape")
      ) {
        landscape++;
      }
    }

    return { all: creatives.length, square, portrait, landscape };
  }, [creatives]);

  if (brandLoading) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <div role="status" className="text-muted-foreground">
          <p className="text-sm">{t("Loading studio workspace…")}</p>
        </div>
      </div>
    );
  }

  if (brandError) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center px-6">
        <div className="max-w-md text-center">
          <p role="alert" className="text-sm font-medium text-destructive">
            {brandError}
          </p>
          <button
            type="button"
            onClick={retry}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90"
          >
            {t("Try again")}
          </button>
        </div>
      </div>
    );
  }

  if (!active) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center px-6">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-semibold tracking-tight">
            {t("Select a brand to view studio creatives")}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t(
              "Choose a brand from the sidebar or create a new one to access your creatives and generate new campaign imagery.",
            )}
          </p>
        </div>
      </div>
    );
  }

  if (campaignId && !loading && !campaign && !error) {
    return (
      <div className="mx-auto max-w-xl p-10 text-center">
        <h1 className="text-xl font-semibold">{t("Campaign not found")}</h1>
        <Link
          href="/workspace/campaigns"
          className="mt-4 inline-block text-sm underline"
        >
          {t("Back to campaigns")}
        </Link>
      </div>
    );
  }

  return (
    <div
      className="mx-auto flex min-h-full w-full max-w-7xl flex-col gap-5 px-6 py-4 md:px-10"
    >
      <NewCampaignDialog
        key={`${active.id}:${campaignSettingsOpen ? (campaign?.id ?? "edit") : "new"}`}
        brandId={active.id}
        open={campaignDialogOpen || campaignSettingsOpen}
        onOpenChange={(open) => {
          if (!open) {
            setCampaignDialogOpen(false);
            setCampaignSettingsOpen(false);
          }
        }}
        campaign={campaignSettingsOpen ? (campaign ?? null) : null}
      />
      {campaignId && (
        <Link
          href="/workspace/campaigns"
          className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} />
          {t("Back to Home")}
        </Link>
      )}
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-0">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {campaignId
              ? (campaign?.title ?? t("Loading campaigns…"))
              : firstName
                ? `${t("Welcome back")}, ${firstName}`
                : t("Welcome back")}
            {campaignId && (
              <CampaignPlatformLogo
                platforms={campaign?.context?.platforms}
                size={22}
              />
            )}
          </h1>
          {campaignId ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {t("All projects and creatives for this campaign.")}
            </p>
          ) : (
            <HomeBrandSummary
              brand={active}
              campaignCount={campaigns.length}
              creativeCount={allCreatives.length}
            />
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {(campaignId ? projects : allProjects).length > 0 && (
            <button
              type="button"
              onClick={handleOpenLatest}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t("Open creative")}
            </button>
          )}

          <button
            type="button"
            disabled={creating || loading}
            onClick={() => void handleCreateNew()}
            className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background hover:opacity-90 disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t(
              creating
                ? "Creating creative…"
                : campaignId
                  ? "New creative"
                  : "New Campaign",
            )}
          </button>
          {campaignId && campaign && (
            <CampaignShareButton
              key={campaign.id}
              campaignId={campaign.id}
              shareToken={campaign.shareToken ?? null}
            />
          )}
          {campaignId && campaign && (
            <button
              type="button"
              aria-label={t("Edit campaign settings")}
              title={t("Edit campaign settings")}
              onClick={() => setCampaignSettingsOpen(true)}
              className="inline-flex size-10 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Settings2 size={17} aria-hidden="true" />
            </button>
          )}
          {campaignId && campaign && (
            <DeleteStudioCampaignButton
              campaignId={campaign.id}
              title={campaign.title}
              projectCount={
                allProjects.filter(
                  (project) => project.campaignId === campaign.id,
                ).length
              }
              onDeleted={() => handleCampaignDeleted(campaign.id)}
            />
          )}
        </div>
      </div>

      {!campaignId && !loading && (
        <>
          <GettingStartedChecklist
            key={active.id}
            brandId={active.id}
            firstCampaignId={campaigns[0]?.id ?? null}
            creativeCount={allCreatives.length}
            onCreateCampaign={() => setCampaignDialogOpen(true)}
          />
          <HomePerformanceOverview brandId={active.id} />
        </>
      )}

      {campaign && (
        <CampaignGoalSettings
          key={`${campaign.id}:${campaign.goal}`}
          campaign={campaign}
        />
      )}

      {campaign && (
        <CreativePerformancePanel
          brandId={active.id}
          scope={{ kind: "campaign", id: campaign.id }}
          creatives={creatives}
          isDemo={isDemoCampaign(campaign.title)}
        />
      )}

      {!campaignId && (
        <section aria-label={t("Campaign folders")} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((folder) => (
              <div
                key={folder.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-4 transition-colors hover:bg-muted/50"
              >
                <Link
                  href={`/workspace/campaigns/${folder.id}`}
                  className="flex min-w-0 flex-1 items-center gap-4 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <Folder size={22} />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-semibold">
                      <span className="truncate">{folder.title}</span>
                      <CampaignPlatformLogo
                        platforms={folder.context?.platforms}
                      />
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {
                        allProjects.filter(
                          (project) => project.campaignId === folder.id,
                        ).length
                      }{" "}
                      {t("projects")}
                    </span>
                  </span>
                </Link>
                {allProjects.some(
                  (project) =>
                    project.campaignId === folder.id && project.workflowEnabled,
                ) && (
                  <span
                    role="status"
                    aria-label={t("Workflow active")}
                    title={t("Workflow active")}
                  >
                    <LoaderCircle
                      size={17}
                      aria-hidden="true"
                      className="animate-spin text-emerald-700"
                    />
                  </span>
                )}
                <DeleteStudioCampaignButton
                  campaignId={folder.id}
                  title={folder.title}
                  projectCount={
                    allProjects.filter(
                      (project) => project.campaignId === folder.id,
                    ).length
                  }
                  onDeleted={() => handleCampaignDeleted(folder.id)}
                />
              </div>
            ))}
            {!loading && campaigns.length === 0 && (
              <button
                type="button"
                onClick={() => setCampaignDialogOpen(true)}
                className="flex min-h-28 items-center justify-center gap-2 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground hover:bg-muted/50"
              >
                <Plus size={18} />
                {t("Create your first campaign")}
              </button>
            )}
          </div>
        </section>
      )}

      <section
        aria-labelledby="campaign-projects-heading"
        className="flex flex-col gap-3"
      >
        {campaignId && !loading && projects.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <Folder size={28} className="mx-auto mb-3 text-muted-foreground" />
            <h3 className="text-sm font-medium">{t("No projects yet")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Create a project to start working on this campaign.")}
            </p>
            <button
              type="button"
              disabled={creating || !campaign}
              onClick={() => void handleCreateNew()}
              className="mt-4 rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
            >
              {t(creating ? "Creating creative…" : "New creative")}
            </button>
          </div>
        )}
        {projects.length > 0 && (
          <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {projects.map((project) => (
              <CampaignProjectCard
                key={project.id}
                project={project}
                creatives={creatives.filter(
                  (creative) => creative.projectId === project.id,
                )}
                campaigns={campaigns}
                isMoving={movingProject !== null}
                onMove={(id, destination) => void moveProject(id, destination)}
                onDeleted={handleProjectDeleted}
              />
            ))}
            {campaignId && (
              <button
                type="button"
                disabled={creating || loading || !campaign}
                onClick={() => void handleCreateNew()}
                className="flex aspect-[16/10] flex-col items-center justify-center gap-1.5 self-start rounded-xl border border-dashed border-border text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                <Plus size={20} aria-hidden="true" />
                {t("New creative")}
              </button>
            )}
          </div>
        )}
      </section>

      {/* Creatives Gallery Section */}
      <section
        aria-labelledby="creatives-gallery-heading"
        className="flex flex-col gap-4"
      >
        {/* Gallery Section Header & Toolbar */}
        <div className="flex flex-col gap-3">
          <h2
            id="creatives-gallery-heading"
            className="text-base font-semibold tracking-tight text-foreground"
          >
            <button
              type="button"
              aria-expanded={isGalleryOpen}
              onClick={() => setGalleryToggle(!isGalleryOpen)}
              className="flex items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t("All creatives")}
              <span className="px-1 text-xs font-medium text-muted-foreground">
                {creatives.length}
              </span>
              <ChevronDown
                size={16}
                aria-hidden="true"
                className={`text-muted-foreground transition-transform ${isGalleryOpen ? "" : "-rotate-90"}`}
              />
            </button>
          </h2>

          <div
            className={`min-w-0 flex-col gap-3 sm:flex-row sm:items-center ${isGalleryOpen ? "flex" : "hidden"}`}
          >
            {/* Format tabs */}
            <div className="inline-flex min-w-0 max-w-full items-center overflow-x-auto rounded-lg bg-muted p-1 text-xs">
              <button
                type="button"
                onClick={() => setFormatFilter("all")}
                aria-pressed={formatFilter === "all"}
                className={`shrink-0 rounded-md px-3 py-1.5 font-medium transition-colors ${
                  formatFilter === "all"
                    ? "bg-background text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t("All")} ({formatCounts.all})
              </button>
              <button
                type="button"
                onClick={() => setFormatFilter("square")}
                aria-pressed={formatFilter === "square"}
                className={`shrink-0 rounded-md px-3 py-1.5 font-medium transition-colors ${
                  formatFilter === "square"
                    ? "bg-background text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t("Square")} 1:1 ({formatCounts.square})
              </button>
              <button
                type="button"
                onClick={() => setFormatFilter("portrait")}
                aria-pressed={formatFilter === "portrait"}
                className={`shrink-0 rounded-md px-3 py-1.5 font-medium transition-colors ${
                  formatFilter === "portrait"
                    ? "bg-background text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t("Portrait")} 4:5 ({formatCounts.portrait})
              </button>
              {formatCounts.landscape > 0 && (
                <button
                  type="button"
                  onClick={() => setFormatFilter("landscape")}
                  aria-pressed={formatFilter === "landscape"}
                  className={`shrink-0 rounded-md px-3 py-1.5 font-medium transition-colors ${
                    formatFilter === "landscape"
                      ? "bg-background text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t("Landscape")} ({formatCounts.landscape})
                </button>
              )}
            </div>

            {/* Search input */}
            <div className="relative w-full shrink-0 sm:w-64">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("Search creatives…")}
                aria-label={t("Search creatives")}
                className="w-full rounded-lg border border-border bg-background py-2 pl-3 pr-14 text-xs placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={t("Clear search")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded text-xs text-muted-foreground hover:text-foreground"
                >
                  {t("Clear")}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Creatives Grid */}
        {isGalleryOpen && (
          <>
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-square w-full animate-pulse rounded-lg border border-border/70 bg-muted/40"
                  />
                ))}
              </div>
            ) : creatives.length === 0 ? (
              /* Empty State: No creatives yet */
              <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background p-8 text-center">
                <h3 className="text-xl font-semibold tracking-tight text-foreground">
                  {t("No creatives created yet")}
                </h3>
                <p className="mt-2 max-w-md text-sm text-muted-foreground leading-relaxed">
                  {t(
                    campaignId
                      ? "Create a project in this campaign to start generating creatives."
                      : "Create a campaign, add projects, and keep your creatives organized.",
                  )}
                </p>
                <button
                  type="button"
                  disabled={creating || loading}
                  onClick={() => void handleCreateNew()}
                  className="mt-6 inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {t(
                    creating
                      ? "Creating creative…"
                      : campaignId
                        ? "New creative"
                        : "New Campaign",
                  )}
                </button>
              </div>
            ) : filteredCreatives.length === 0 ? (
              /* Empty State: Filter/search returned nothing */
              <div className="flex min-h-[300px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background p-8 text-center">
                <h3 className="text-base font-semibold text-foreground">
                  {t("No creatives match your filter")}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t(
                    "Try adjusting your search terms or clearing format filters.",
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setFormatFilter("all");
                  }}
                  className="mt-4 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                >
                  {t("Reset filters")}
                </button>
              </div>
            ) : (
              /* Square Format Creatives Grid */
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5 sm:gap-6">
                {filteredCreatives.map((creative) => (
                  <StudioCreativeCard
                    key={creative.id}
                    creative={creative}
                    campaignId={
                      allProjects.find(
                        (project) => project.id === creative.projectId,
                      )?.campaignId
                    }
                  />
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
        >
          {error}
        </div>
      )}
    </div>
  );
}
