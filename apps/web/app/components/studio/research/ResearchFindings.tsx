"use client";

import type { CreativeRun } from "@/lib/api/harness";
import type { ResearchedBrand } from "@/lib/research-run";
import { useLanguage } from "../../providers/language-context";
import ExpandableText from "./ExpandableText";

interface ResearchFindingsProps {
  readonly run: CreativeRun;
  readonly brands: readonly ResearchedBrand[];
  readonly isActive: boolean;
}

/** The research conclusion in plain words, with the numbers behind it. */
export default function ResearchFindings({
  run,
  brands,
  isActive,
}: ResearchFindingsProps): React.ReactNode {
  const { t } = useLanguage();
  const advertisersWithAds = brands.filter((brand) => brand.adCount > 0).length;
  const stats = [
    { label: "Brands checked", value: brands.length },
    { label: "Competitor ads", value: run.competitorAds?.length ?? 0 },
    { label: "Advertisers with ads", value: advertisersWithAds },
    { label: "Sources read", value: run.sources.length },
  ];
  return (
    <section aria-labelledby="research-findings" className="space-y-4">
      <h2 id="research-findings" className="text-base font-semibold">
        {t("What research found")}
      </h2>
      {run.competitiveAnalysis ? (
        <ExpandableText
          text={run.competitiveAnalysis.summary}
          className="max-w-3xl text-[15px] leading-7 text-foreground/90"
          clampClassName="line-clamp-3"
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          {t(
            isActive
              ? "Research is still running. The findings will appear here once the competitive review is ready."
              : "No competitive review yet.",
          )}
        </p>
      )}
      <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label}>
            <dt className="text-xs text-muted-foreground">{t(stat.label)}</dt>
            <dd className="m-0 text-2xl font-semibold tabular-nums tracking-tight">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
