"use client";

import type { CreativeRun } from "@/lib/api/harness";
import { staticAdFormat } from "@/lib/ad-formats";
import { missingBelief } from "@/lib/missing-belief";
import { useLanguage } from "../providers/language-context";
import AngleEvidenceList from "../studio/research/AngleEvidenceList";
import { angleEvidence } from "../studio/research/angle-evidence";

/** Each bet with the message it tests and the customer words, searches and ads behind it. */
export default function BetsOutput({
  run,
}: {
  run: CreativeRun;
}): React.ReactNode {
  const { t } = useLanguage();
  const angles = run.proposals?.angles ?? [];
  return (
    <ol className="m-0 grid list-none gap-4 p-0">
      {angles.map((angle, index) => (
        <li key={angle.id} className="flex flex-col gap-1">
          <p className="m-0 text-sm font-semibold text-foreground">
            {index + 1} · {angle.title}
          </p>
          <p className="m-0 text-sm text-muted-foreground">{angle.message}</p>
          {missingBelief(angle.missingBelief) && (
            <p className="m-0 text-xs text-muted-foreground">
              {t("Doubt it removes")}:{" "}
              {t(missingBelief(angle.missingBelief)!.doubt)}
            </p>
          )}
          {staticAdFormat(angle.format) && (
            <p className="m-0 text-xs text-muted-foreground">
              {t("Format")}: {t(staticAdFormat(angle.format)!.label)}
            </p>
          )}
          <AngleEvidenceList items={angleEvidence(angle, run.competitorAds)} />
        </li>
      ))}
    </ol>
  );
}
