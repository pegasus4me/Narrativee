"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Package, Pencil, X } from "lucide-react";
import { useBrands } from "@/app/components/workspace/BrandProvider";
import { useLanguage } from "@/app/components/providers/language-context";
import { getBrandBrain } from "@/lib/api/brand-brain";
import {
  listStudioCreatives,
  listStudioProjects,
  renameStudioProject,
  setStudioProjectProduct,
  type StudioChat,
  type StudioCreativeSummary,
} from "@/lib/api/studio";
import AgentAvatarStack from "./AgentAvatarStack";
import CreativeHarness from "./CreativeHarness";
import CreativeCard from "./CreativeCard";
import CreativeThumbnail from "./CreativeThumbnail";
import StudioPanel from "./StudioPanel";
import StudioPrompt from "./StudioPrompt";
import { CreativePerformancePanel } from "./performance";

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
  const [harnessActive, setHarnessActive] = useState(false);
  // Bumped after angle creatives are generated, so the variations reload.
  const [libraryVersion, setLibraryVersion] = useState(0);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  // The creative the Studio prompt retouches; null means the prompt steers the research.
  const [retouchedId, setRetouchedId] = useState<string | null>(null);
  const retouched = creatives.find(({ id }) => id === retouchedId) ?? null;
  // Bumped when a direction is sent, so the feed reloads the steered run at once.
  const [studioRunVersion, setStudioRunVersion] = useState(0);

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
  }, [active?.id, campaignId, creativeId, t, libraryVersion]);

  async function saveName(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!project || savingName) return;
    const title = nameDraft.trim();
    if (!title) return;
    if (title === project.title) {
      setEditingName(false);
      return;
    }
    setSavingName(true);
    setError(null);
    try {
      const updated = await renameStudioProject(project.id, title);
      setProject({ ...project, title: updated.title });
      setEditingName(false);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Could not rename the project"),
      );
    } finally {
      setSavingName(false);
    }
  }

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

  // Reloads keep the page (and an open Studio panel) mounted; only the first load blocks.
  if (loading && !project)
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
    <div className="mx-auto flex min-h-full w-full max-w-7xl flex-col gap-8 px-6 py-8 md:px-10">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div>
          <Link
            href={`/workspace/campaigns/${campaignId}`}
            className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={16} /> {t("Back to campaign")}
          </Link>
          {editingName ? (
            <form
              onSubmit={(event) => void saveName(event)}
              className="flex items-center gap-1"
            >
              <input
                autoFocus
                aria-label={t("Creative name")}
                maxLength={100}
                value={nameDraft}
                disabled={savingName}
                onChange={(event) => setNameDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    setNameDraft(project.title);
                    setEditingName(false);
                  }
                }}
                className="h-10 min-w-0 rounded-md border border-border bg-background px-2 text-2xl font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <button
                type="submit"
                aria-label={t("Save name")}
                disabled={savingName || !nameDraft.trim()}
                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                <Check size={18} />
              </button>
              <button
                type="button"
                aria-label={t("Cancel")}
                disabled={savingName}
                onClick={() => {
                  setNameDraft(project.title);
                  setEditingName(false);
                }}
                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                {project.title}
              </h1>
              <button
                type="button"
                aria-label={t("Rename creative")}
                title={t("Rename creative")}
                onClick={() => {
                  setNameDraft(project.title);
                  setEditingName(true);
                }}
                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Pencil size={16} />
              </button>
            </div>
          )}
          <div className="mt-2 flex items-center gap-2">
            <Package
              size={16}
              aria-hidden="true"
              className="shrink-0 text-muted-foreground"
            />
            <select
              id="creative-product"
              aria-label={t("Product")}
              value={project.productId ?? ""}
              disabled={saving || harnessActive}
              onChange={(event) => void chooseProduct(event.target.value)}
              className="h-8 max-w-64 cursor-pointer rounded-lg border border-border bg-background px-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <option value="">{t("Choose a product")}</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <AgentAvatarStack isWorking={harnessActive} />
      </header>

      <CreativeHarness
        projectId={project.id}
        productId={project.productId ?? null}
        brandId={project.brandId ?? null}
        onActiveChange={setHarnessActive}
        onCreativesGenerated={() => setLibraryVersion((version) => version + 1)}
        showTeam
        onOpenStudio={() => setIsStudioOpen(true)}
      />

      <StudioPanel
        isOpen={isStudioOpen}
        title={project.title}
        onClose={() => setIsStudioOpen(false)}
        footer={
          <StudioPrompt
            projectId={project.id}
            onSent={() => setStudioRunVersion((version) => version + 1)}
            retouch={retouched}
            onRetouched={() => setLibraryVersion((version) => version + 1)}
            onClearRetouch={() => setRetouchedId(null)}
          />
        }
      >
        <CreativeHarness
          reloadToken={studioRunVersion}
          projectId={project.id}
          productId={project.productId ?? null}
          brandId={project.brandId ?? null}
          mode="panel"
          onCreativesGenerated={() =>
            setLibraryVersion((version) => version + 1)
          }
        >
          {creatives.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-semibold">
                {t("Generated creatives")}
              </h2>
              <div className="flex flex-wrap gap-2">
                {creatives.map((creative) => (
                  <CreativeThumbnail
                    key={creative.id}
                    creative={creative}
                    isSelected={creative.id === retouchedId}
                    onSelect={() =>
                      setRetouchedId((current) =>
                        current === creative.id ? null : creative.id,
                      )
                    }
                  />
                ))}
              </div>
            </section>
          )}
        </CreativeHarness>
      </StudioPanel>

      {(project.brandId || active?.id) && (
        <CreativePerformancePanel
          brandId={(project.brandId ?? active?.id)!}
          scope={{ kind: "project", id: project.id }}
          creatives={creatives}
        />
      )}

      <section>
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold">{t("Creative variations")}</h2>
          <span className="text-xs text-muted-foreground">
            {creatives.length}
          </span>
        </div>
        {creatives.length ? (
          <div className="grid grid-cols-2 items-start gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {creatives.map((creative) => (
              <CreativeCard
                key={creative.id}
                creative={creative}
                brandName={active?.name}
              />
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
