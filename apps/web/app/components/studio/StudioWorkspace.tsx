"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, X } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "../providers/language-context";
import { getStudioProject, type StudioProject } from "@/lib/api/studio";
import BrandBrainPanel from "@/app/workspace/brand-brain/BrandBrainPanel";
import StudioResearchPanel from "./StudioResearchPanel";
import StudioHeader from "./StudioHeader";
import StudioProjectName from "./StudioProjectName";
import { STUDIO_VIEW_EVENT, type StudioView } from "./StudioAgentPanel";
import { DeleteStudioProjectButton } from "./StudioTrashButton";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/motion/breadcrumb";

export default function StudioWorkspace({
  projectId,
  children,
}: {
  projectId?: string;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [project, setProject] = useState<StudioProject | null>(null);
  const [view, setView] = useState<StudioView>("canvas");
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!projectId) return;
    const controller = new AbortController();
    getStudioProject(projectId, controller.signal)
      .then(({ project }) => {
        if (controller.signal.aborted) return;
        setProject(project);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(
            cause instanceof Error ? cause.message : "Could not load workspace",
          );
      });
    const timer = window.setTimeout(
      () => setRevision((value) => value + 1),
      5000,
    );
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [projectId, revision]);
  useEffect(() => {
    const show = (raw: Event) => {
      const detail = (
        raw as CustomEvent<{ projectId: string; view: StudioView }>
      ).detail;
      if (detail?.projectId === projectId) setView(detail.view);
    };
    window.addEventListener(STUDIO_VIEW_EVENT, show);
    return () => window.removeEventListener(STUDIO_VIEW_EVENT, show);
  }, [projectId]);
  return (
    <Dialog.Root
      open={view === "brain"}
      onOpenChange={(open) => setView(open ? "brain" : "canvas")}
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
        <header className="flex h-12 shrink-0 items-center gap-3 px-4">
          <Link
            href={
              project?.campaignId
                ? `/workspace/campaigns/${project.campaignId}`
                : "/workspace/studio"
            }
            aria-label={t(
              project?.campaignId ? "Back to campaign" : "Back to campaigns",
            )}
            title={project?.campaignTitle ?? t("Campaigns")}
            className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft size={16} />
          </Link>
          <Breadcrumb className="min-w-0 flex-1">
            <BreadcrumbList className="flex-nowrap overflow-hidden text-xs">
              <BreadcrumbItem key="brand" className="min-w-0">
                <span className="min-w-0 truncate px-2 text-xs text-muted-foreground">
                  {project?.brandName ?? "Studio"}
                </span>
              </BreadcrumbItem>
              {project?.campaignId && (
                <BreadcrumbItem
                  key={`campaign-${project.campaignId}`}
                  className="min-w-0"
                >
                  <BreadcrumbSeparator>&gt;</BreadcrumbSeparator>
                  <BreadcrumbLink
                    render={(props) => (
                      <Link
                        href={`/workspace/campaigns/${project.campaignId}`}
                        {...props}
                      />
                    )}
                    className="max-w-40 truncate"
                  >
                    {project.campaignTitle ?? t("Campaign")}
                  </BreadcrumbLink>
                </BreadcrumbItem>
              )}
              <BreadcrumbItem key={`project-${project?.id ?? "loading"}`} className="min-w-0">
                <BreadcrumbSeparator>&gt;</BreadcrumbSeparator>
                <BreadcrumbPage className="min-w-0 !px-0">
                  {project ? (
                    <StudioProjectName
                      key={project.id}
                      projectId={project.id}
                      title={project.title ?? "Untitled"}
                      onRenamed={(title) => {
                        setProject((current) =>
                          current ? { ...current, title } : current,
                        );
                        setRevision((value) => value + 1);
                      }}
                      onError={setError}
                    />
                  ) : (
                    <span className="text-sm font-semibold">Untitled</span>
                  )}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          {project && project.kind !== "discovery" && (
            <DeleteStudioProjectButton
              projectId={project.id}
              title={project.title ?? "Untitled"}
              onDeleted={() =>
                router.replace(
                  project.campaignId
                    ? `/workspace/campaigns/${project.campaignId}`
                    : "/workspace/studio",
                )
              }
            />
          )}
          <StudioHeader canOpenBrandBrain={Boolean(project)} />
        </header>
        {error && (
          <p role="alert" className="px-4 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <main
          aria-label="Creative workspace"
          className="relative min-h-0 flex-1"
        >
          <div className={view === "research" ? "hidden" : "h-full"}>
            {children}
          </div>
          {project && (
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-[1200] bg-black/25 backdrop-blur-md" />
              <Dialog.Content
                aria-describedby={undefined}
                className="studio-theme fixed left-1/2 top-1/2 z-[1201] h-[85dvh] max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-6xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-neutral-200 bg-white text-foreground shadow-xl outline-none"
              >
                <Dialog.Title className="sr-only">Brand Brain</Dialog.Title>
                <Dialog.Close
                  aria-label="Close Brand Brain"
                  className="absolute right-4 top-4 rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <X size={18} />
                </Dialog.Close>
                <BrandBrainPanel
                  key={project.brandId}
                  brandId={project.brandId}
                  website={project.brandUrl}
                />
              </Dialog.Content>
            </Dialog.Portal>
          )}
          {view === "research" && project && (
            <div className="h-full overflow-y-auto p-6 md:p-10">
              <div className="mx-auto max-w-2xl">
                <h1 className="mb-2 text-xl font-medium text-foreground">
                  Research with Scout
                </h1>
                <p className="mb-6 text-sm leading-6 text-zinc-500">
                  Understand your brand and competitor positioning. Website
                  evidence guides creative ideas; it does not establish ad
                  conversion performance.
                </p>
                <StudioResearchPanel
                  project={project}
                  busy={false}
                  exploreLabel="Create from this research"
                  onUpdated={() => setRevision((value) => value + 1)}
                  onExplore={() => {
                    setView("canvas");
                    window.dispatchEvent(
                      new CustomEvent("narrativee:studio-brief", {
                        detail: {
                          projectId: project.id,
                          content:
                            "Create a social post that highlights a differentiation opportunity from the competitor analysis. Use only verified brand facts.",
                        },
                      }),
                    );
                  }}
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </Dialog.Root>
  );
}
