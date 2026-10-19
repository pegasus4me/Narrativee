"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useBrands } from "@/app/components/workspace/BrandProvider";
import { useLanguage } from "@/app/components/providers/language-context";
import {
  listStudioCreatives,
  listStudioProjects,
  type StudioChat,
  type StudioCreativeSummary,
} from "@/lib/api/studio";
import { projectImageUrl } from "@/lib/api/studio-canvas";

export default function StudioVisualDisplay({
  projectId,
}: {
  projectId?: string;
}) {
  const { t } = useLanguage();
  const { active } = useBrands();
  const [project, setProject] = useState<StudioChat | null>(null);
  const [creatives, setCreatives] = useState<StudioCreativeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!active?.id) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    Promise.all([
      listStudioProjects(active.id, controller.signal),
      listStudioCreatives(active.id, controller.signal),
    ])
      .then(([projects, allCreatives]) => {
        if (controller.signal.aborted) return;
        setProject(
          projectId
            ? (projects.find((item) => item.id === projectId) ?? null)
            : null,
        );
        setCreatives(
          projectId
            ? allCreatives.filter(
                (creative) => creative.projectId === projectId,
              )
            : allCreatives,
        );
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          cause instanceof Error
            ? cause.message
            : t("Could not load Studio visuals"),
        );
        setLoading(false);
      });
    return () => controller.abort();
  }, [active?.id, projectId, t]);

  if (loading)
    return (
      <div role="status" className="p-8 text-sm text-muted-foreground">
        {t("Loading visuals…")}
      </div>
    );
  if (error || (projectId && !project))
    return (
      <div role="alert" className="p-8 text-sm text-destructive">
        {error ?? t("Creative not found")}
      </div>
    );

  return (
    <main className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-6 p-6 md:p-10">
      <header className="flex items-center gap-3">
        {project?.campaignId && (
          <Link
            href={`/workspace/campaigns/${project.campaignId}/creatives/${project.id}`}
            aria-label={t("Back to creative")}
            className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft size={16} />
          </Link>
        )}
        <div>
          <p className="text-xs text-muted-foreground">Studio</p>
          <h1 className="text-xl font-semibold">
            {project?.title ?? t("Creative library")}
          </h1>
        </div>
      </header>
      {creatives.length ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {creatives.map((creative) => (
            <figure
              key={creative.id}
              className="overflow-hidden rounded-xl border border-border bg-background"
            >
              <img
                src={projectImageUrl(creative.projectId, creative.assetId)}
                alt={creative.name}
                crossOrigin="use-credentials"
                className="aspect-square w-full object-contain bg-muted p-4"
              />
              <figcaption className="border-t border-border px-4 py-3">
                <p className="truncate text-sm font-medium">{creative.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {creative.width} × {creative.height}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="flex min-h-72 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
          {t("No visuals yet")}
        </div>
      )}
    </main>
  );
}
