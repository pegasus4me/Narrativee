"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { BrandCompetitor } from "@/lib/api/brand-brain";
import { useLanguage } from "@/app/components/providers/language-context";
import type { BrandBrainController } from "./useBrandBrain";
import { CompetitorForm } from "./CompetitorForm";
import { CompetitorRow } from "./CompetitorRow";

/** The brand's competitors: found by the scan, completed and extended by the user. */
export function BrandCompetitors({
  brain,
  brandId,
}: {
  brain: BrandBrainController;
  brandId: string;
}): React.ReactNode {
  const { t } = useLanguage();
  const [editing, setEditing] = useState<BrandCompetitor | "new" | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const competitors = brain.data?.competitors ?? [];

  if (editing)
    return (
      <CompetitorForm
        key={editing === "new" ? "new" : editing.id}
        brandId={brandId}
        competitor={editing === "new" ? undefined : editing}
        onSaved={async () => {
          await brain.refresh();
          setEditing(null);
        }}
        onCancel={() => setEditing(null)}
      />
    );

  return (
    <section aria-labelledby="brand-competitors" className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="brand-competitors" className="m-0 text-lg font-medium">
            {t("Competitors")}
            {competitors.length > 0 && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {competitors.length}
              </span>
            )}
          </h2>
          <p className="m-0 mt-2 text-sm text-muted-foreground">
            {t(
              "The brands your agents study. Their Meta page pulls exactly their ads.",
            )}
          </p>
        </div>
        <button
          type="button"
          disabled={brain.busy}
          onClick={() => setEditing("new")}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-40"
        >
          <Plus size={15} />
          {t("Add competitor")}
        </button>
      </div>
      {competitors.length ? (
        <ul className="divide-y divide-border rounded-xl border border-border px-4">
          {competitors.map((competitor) => (
            <CompetitorRow
              key={competitor.id}
              competitor={competitor}
              busy={brain.busy}
              removing={removing === competitor.id}
              onEdit={() => setEditing(competitor)}
              onAskRemove={() => setRemoving(competitor.id)}
              onConfirmRemove={() =>
                void brain
                  .archiveCompetitor(competitor.id)
                  .then((removed) => removed && setRemoving(null))
              }
              onCancelRemove={() => setRemoving(null)}
            />
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          {t(
            "No competitors yet. They are found when your website is scanned, or add them yourself.",
          )}
        </p>
      )}
    </section>
  );
}
