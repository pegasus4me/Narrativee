"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Star } from "lucide-react";
import { useBrands } from "@/app/components/workspace/BrandProvider";
import { useLanguage } from "@/app/components/providers/language-context";
import {
  listStudioCreatives,
  listStudioProjects,
  type StudioChat,
  type StudioCreativeSummary,
} from "@/lib/api/studio";
import CreativeHarness from "./CreativeHarness";
import CreativeCard from "./CreativeCard";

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
  // Bumped after angle creatives are generated, so the library reloads.
  const [libraryVersion, setLibraryVersion] = useState(0);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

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
  }, [active?.id, projectId, t, libraryVersion]);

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

  const favoriteCount = creatives.filter(
    (creative) => creative.isFavorite,
  ).length;
  const visibleCreatives = showFavoritesOnly
    ? creatives.filter((creative) => creative.isFavorite)
    : creatives;
  const markFavorite = (assetId: string, isFavorite: boolean) =>
    setCreatives((current) =>
      current.map((creative) =>
        creative.assetId === assetId ? { ...creative, isFavorite } : creative,
      ),
    );
  const creativeGallery = visibleCreatives.length ? (
    <div
      aria-label={t("Creative variations")}
      className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {visibleCreatives.map((creative) => (
        <CreativeCard
          key={creative.id}
          creative={creative}
          brandName={active?.name}
          onFavoriteChange={(isFavorite) =>
            markFavorite(creative.assetId, isFavorite)
          }
        />
      ))}
    </div>
  ) : (
    <div className="flex min-h-72 items-center justify-center text-muted-foreground">
      {showFavoritesOnly ? t("No favorites yet") : t("No visuals yet")}
    </div>
  );

  return (
    <main className="mx-auto flex min-h-full w-full max-w-9xl flex-col gap-6 p-6 md:p-10">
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
        <button
          type="button"
          aria-pressed={showFavoritesOnly}
          onClick={() => setShowFavoritesOnly((current) => !current)}
          className={`ml-auto flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
            showFavoritesOnly
              ? "border-amber-500 bg-amber-50 text-amber-700"
              : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <Star size={16} fill={showFavoritesOnly ? "currentColor" : "none"} />
          {t("Favorites only")}
          <span className="text-xs">{favoriteCount}</span>
        </button>
      </header>
      {project?.campaignId ? (
        <CreativeHarness
          projectId={project.id}
          productId={project.productId ?? null}
          brandId={project.brandId ?? null}
          mode="studio"
          onCreativesGenerated={() =>
            setLibraryVersion((version) => version + 1)
          }
        >
          {creativeGallery}
        </CreativeHarness>
      ) : (
        creativeGallery
      )}
    </main>
  );
}
