"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useBrands } from "@/app/components/workspace/BrandProvider";
import StudioAdReferences from "@/app/components/studio/StudioAdReferences";
import { listStudioProjects, type StudioChat } from "@/lib/api/studio";

const noop = () => {};

export default function AdsPage() {
  const { active, loading: brandLoading, error: brandError } = useBrands();
  const [project, setProject] = useState<StudioChat | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!active?.id) {
      setProject(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    listStudioProjects(active.id)
      .then((projects) => {
        if (!cancelled) setProject(projects[0] ?? null);
      })
      .catch((cause: unknown) => {
        if (!cancelled)
          setError(
            cause instanceof Error ? cause.message : "Could not load Ads.",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [active?.id]);

  return (
    <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-6 px-6 py-8 md:px-10">
      {brandLoading || loading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading Ads…
        </p>
      ) : brandError || error ? (
        <p role="alert" className="text-sm text-destructive">
          {brandError || error}
        </p>
      ) : !active?.id ? (
        <p className="text-sm text-muted-foreground">
          Select or create a brand to search its ad references.
        </p>
      ) : !project ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-border p-6">
          <p className="text-sm text-muted-foreground">
            Start a campaign in Studio to enable ad searches for this brand.
          </p>
          <Link
            href="/workspace/studio"
            className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background"
          >
            Open Studio
          </Link>
        </div>
      ) : (
        <StudioAdReferences
          projectId={project.id}
          disabled={false}
          onBusyChange={noop}
          onSelected={noop}
          inline
          viewOnly
        />
      )}
    </div>
  );
}
