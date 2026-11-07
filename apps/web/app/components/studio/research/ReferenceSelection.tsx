"use client";

import { X } from "lucide-react";
import { MAX_REFERENCE_ADS } from "@/lib/angle-creative-brief";
import { useLanguage } from "../../providers/language-context";
import StudioAdReferences from "../StudioAdReferences";

/** An ad imported from the Meta Ad Library search rather than picked from the research. */
export interface ImportedReference {
  readonly id: string;
  readonly advertiser: string;
}

export interface ReferenceSelectionProps {
  readonly projectId: string;
  readonly pickedCount: number;
  readonly imported: readonly ImportedReference[];
  readonly disabled: boolean;
  readonly onImport: (reference: ImportedReference) => void;
  readonly onRemoveImported: (id: string) => void;
  readonly onBusyChange: (isBusy: boolean) => void;
}

/** What the next creatives will be based on, and a way to bring an ad from any brand. */
export default function ReferenceSelection({
  projectId,
  pickedCount,
  imported,
  disabled,
  onImport,
  onRemoveImported,
  onBusyChange,
}: ReferenceSelectionProps): React.ReactNode {
  const { t } = useLanguage();
  const total = pickedCount + imported.length;
  return (
    <section
      aria-label={t("Creative references")}
      className="space-y-3 rounded-xl bg-muted/50 px-4 py-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          {total
            ? `${t("Creatives will follow your references")} (${total}/${MAX_REFERENCE_ADS})`
            : t(
                "No reference picked: creatives follow the top-ranked competitor ad.",
              )}
        </p>
        <StudioAdReferences
          projectId={projectId}
          disabled={disabled || total >= MAX_REFERENCE_ADS}
          onBusyChange={onBusyChange}
          onSelected={({ id, advertiser }) => onImport({ id, advertiser })}
          addToCanvas={false}
        />
      </div>
      {!!imported.length && (
        <ul className="flex flex-wrap gap-2">
          {imported.map((reference) => (
            <li
              key={reference.id}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-background py-1 pl-3 pr-1 text-xs"
            >
              {reference.advertiser}
              <button
                type="button"
                aria-label={`${t("Remove reference")} ${reference.advertiser}`}
                onClick={() => onRemoveImported(reference.id)}
                className="rounded-full p-1 hover:bg-muted"
              >
                <X size={12} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
