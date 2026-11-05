"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/app/components/providers/language-context";
import { CompetitorRow } from "../brand-brain/CompetitorRow";
import { useBrandBrain } from "../brand-brain/useBrandBrain";

/**
 * The competitors the scan found, for a quick review: the user can drop the wrong
 * ones here and add or edit them later in Brand Brain.
 */
export default function OnboardingCompetitors({
  brandId,
  scanning,
}: {
  brandId: string;
  scanning: boolean;
}): React.ReactNode {
  const { t } = useLanguage();
  const brain = useBrandBrain(brandId);
  const [removing, setRemoving] = useState<string | null>(null);
  const competitors = brain.data?.competitors ?? [];
  const { refresh } = brain;

  // Competitors are saved at the end of the scan, so reload once it finishes.
  useEffect(() => {
    // A failed reload keeps the list already loaded; the first load reports errors.
    if (!scanning) refresh().catch(() => undefined);
  }, [scanning, refresh]);

  if (!scanning && brain.data && !competitors.length) return null;
  return (
    <section aria-labelledby="onboarding-competitors" className="space-y-3">
      <div>
        <h2 id="onboarding-competitors" className="text-lg font-medium">
          {t("Your competitors")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t(
            scanning
              ? "Finding the brands you compete with and their Meta pages…"
              : "Remove any that are not real competitors. You can add more in Brand Brain.",
          )}
        </p>
      </div>
      {!scanning && competitors.length > 0 && (
        <ul className="divide-y divide-border rounded-xl border border-border px-4">
          {competitors.map((competitor) => (
            <CompetitorRow
              key={competitor.id}
              competitor={competitor}
              busy={brain.busy}
              removing={removing === competitor.id}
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
      )}
      {brain.error && (
        <p role="alert" className="text-sm text-destructive">
          {brain.error}
        </p>
      )}
    </section>
  );
}
