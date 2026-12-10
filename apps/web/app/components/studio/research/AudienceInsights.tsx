"use client";

import type { AudienceInsight } from "@/lib/api/harness";
import { useLanguage } from "../../providers/language-context";
import AngleEvidenceList from "./AngleEvidenceList";
import { signalEvidence } from "./angle-evidence";

const KIND_LABELS = {
  pain: "Pain",
  desire: "Desire",
  objection: "Objection",
  trigger: "Buying trigger",
} as const satisfies Record<AudienceInsight["kind"], string>;

/** What the research learned from customers and searches before writing angles. */
export default function AudienceInsights({
  insights,
  hasHeading = true,
}: {
  insights: readonly AudienceInsight[];
  /** Off where the surrounding step already names what this is. */
  hasHeading?: boolean;
}): React.ReactNode {
  const { t } = useLanguage();
  if (!insights.length) return null;
  return (
    <section aria-label={t("What your customers and the market say")} className="space-y-3">
      {hasHeading && (
        <h3 className="text-sm font-semibold">
          {t("What your customers and the market say")}
        </h3>
      )}
      <ul className="m-0 list-none space-y-4 p-0">
        {insights.map((item) => (
          <li key={item.insight} className="space-y-2">
            <p className="text-sm leading-6">
              <span className="font-semibold">{t(KIND_LABELS[item.kind])}:</span>{" "}
              {item.insight}
            </p>
            <AngleEvidenceList items={item.evidence.map(signalEvidence)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
