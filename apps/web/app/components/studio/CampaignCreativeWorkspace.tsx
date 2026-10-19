"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye } from "lucide-react";
import { useBrands } from "@/app/components/workspace/BrandProvider";
import { useLanguage } from "@/app/components/providers/language-context";
import { getBrandBrain } from "@/lib/api/brand-brain";
import {
  listStudioCreatives,
  listStudioProjects,
  setStudioProjectProduct,
  type StudioChat,
  type StudioCreativeSummary,
} from "@/lib/api/studio";
import { projectImageUrl } from "@/lib/api/studio-canvas";

export default function CampaignCreativeWorkspace({
  campaignId,
  creativeId,
}: {
  campaignId: string;
  creativeId: string;
}) {
  const { t } = useLanguage();
  const { active } = useBrands();
  const [project, setProject] = useState<StudioChat | null>(null);
  const [creatives, setCreatives] = useState<StudioCreativeSummary[]>([]);
  const [products, setProducts] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!active?.id) return;
    const controller = new AbortController();
    setLoading(true);
    Promise.all([
      listStudioProjects(active.id, controller.signal),
      listStudioCreatives(active.id, controller.signal),
      getBrandBrain(active.id),
    ])
      .then(([projects, allCreatives, brain]) => {
        if (controller.signal.aborted) return;
        const found = projects.find(
          (item) => item.id === creativeId && item.campaignId === campaignId,
        );
        setProject(found ?? null);
        setCreatives(
          allCreatives.filter((creative) => creative.projectId === creativeId),
        );
        setProducts(
          (brain.products ?? []).map(({ id, name }) => ({ id, name })),
        );
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          cause instanceof Error
            ? cause.message
            : t("Could not load campaign creative"),
        );
        setLoading(false);
      });
    return () => controller.abort();
  }, [active?.id, campaignId, creativeId, t]);

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === project?.productId),
    [products, project?.productId],
  );

  async function chooseProduct(productId: string) {
    if (!project || saving) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await setStudioProjectProduct(
        project.id,
        productId || null,
      );
      setProject({ ...project, productId: updated.productId });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Could not save the product"),
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading)
    return (
      <div role="status" className="p-10 text-sm text-muted-foreground">
        {t("Loading creative…")}
      </div>
    );
  if (!project)
    return (
      <div role="alert" className="p-10 text-sm text-destructive">
        {error ?? t("Creative not found")}
      </div>
    );

  return (
    <div className="mx-auto flex min-h-full max-w-9xl flex-col gap-8 px-6 py-8 md:px-10">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div>
          <Link
            href={`/workspace/campaigns/${campaignId}`}
            className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={16} /> {t("Back to campaign")}
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">
            {project.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("One product, explored through creative angles and variations.")}
          </p>
        </div>
        <Link
          href={`/workspace/studio/${project.id}`}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
        >
          <Eye size={15} /> {t("View in Studio")}
        </Link>
      </header>

      <section className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
        <div className="rounded-xl border border-border bg-background p-5">
          <label htmlFor="creative-product" className="text-sm font-semibold">
            {t("Product")}
          </label>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Choose the Brand Brain product this creative is about.")}
          </p>
          <select
            id="creative-product"
            aria-label={t("Product")}
            value={project.productId ?? ""}
            disabled={saving}
            onChange={(event) => void chooseProduct(event.target.value)}
            className="mt-4 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          >
            <option value="">{t("Choose a product")}</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
          {selectedProduct?.name && (
            <p className="mt-3 text-xs text-muted-foreground">
              {selectedProduct.name} · {t("Brand Brain")}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-border bg-background p-5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <img
              src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/meta-color.png"
              alt="Meta"
              className="h-5 w-5 object-contain"
            />
            {t("Meta performance")}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {t(
              "Results will appear here after this creative is linked to a Meta ad.",
            )}
          </p>
          <span className="mt-4 inline-flex rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
            {t("Waiting for Meta connection")}
          </span>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold">{t("Creative variations")}</h2>
          <span className="text-xs text-muted-foreground">
            {creatives.length}
          </span>
        </div>
        {creatives.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {creatives.map((creative) => (
              <figure
                key={creative.id}
                className="overflow-hidden rounded-xl border border-border bg-background"
              >
                <img
                  src={projectImageUrl(creative.projectId, creative.assetId)}
                  alt={creative.name}
                  crossOrigin="use-credentials"
                  className="aspect-square w-full object-contain bg-muted p-3"
                />
                <figcaption className="truncate border-t border-border px-3 py-2 text-xs text-muted-foreground">
                  {creative.name}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {t(
              "No visual variations yet. They will appear here when produced in Studio.",
            )}
          </div>
        )}
      </section>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
