"use client";

import type { CreativeRun } from "@/lib/api/harness";
import { useLanguage } from "../../providers/language-context";
import ExpandableText from "./ExpandableText";

type Analysis = NonNullable<CreativeRun["competitiveAnalysis"]>;

interface Insight {
  readonly title: string;
  readonly body: string;
  readonly sourceUrl: string | undefined;
}

function InsightList({
  title,
  insights,
}: {
  title: string;
  insights: readonly Insight[];
}): React.ReactNode {
  const { t } = useLanguage();
  if (!insights.length) return null;
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t(title)}
      </h3>
      <ul className="m-0 list-none space-y-3 p-0">
        {insights.map((insight) => (
          <li
            key={insight.title}
            className="rounded-xl border border-border bg-background p-4"
          >
            <p className="text-sm font-medium">{insight.title}</p>
            <ExpandableText
              text={insight.body}
              className="mt-1 text-sm leading-6 text-muted-foreground"
              clampClassName="line-clamp-3"
            />
            {insight.sourceUrl && (
              <a
                href={insight.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-xs underline underline-offset-2"
              >
                {t("Source")}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What competitors repeat, where the openings are, and any published performance figures. */
export default function InsightsSection({
  analysis,
}: {
  analysis: Analysis;
}): React.ReactNode {
  const { t } = useLanguage();
  const patterns = analysis.creativePatterns.map((pattern) => ({
    title: pattern.pattern,
    body: pattern.observation,
    sourceUrl: pattern.sourceUrls[0],
  }));
  const opportunities = analysis.opportunities.map((item) => ({
    title: item.opportunity,
    body: item.rationale,
    sourceUrl: item.sourceUrls[0],
  }));
  const signals = analysis.performanceSignals.map((signal) => ({
    title: `${signal.platform} · ${signal.metric}: ${signal.value}`,
    body: `${signal.qualification} “${signal.evidenceExcerpt}”`,
    sourceUrl: signal.sourceUrl,
  }));
  if (!patterns.length && !opportunities.length && !signals.length) return null;
  return (
    <section aria-labelledby="research-insights" className="space-y-4">
      <h2 id="research-insights" className="text-base font-semibold">
        {t("What it means for your ads")}
      </h2>
      <div className="grid gap-6 lg:grid-cols-2">
        <InsightList title="Creative patterns" insights={patterns} />
        <InsightList title="Creative opportunities" insights={opportunities} />
      </div>
      <InsightList title="Published performance signals" insights={signals} />
    </section>
  );
}
