"use client";

import type { CreativeRun } from "@/lib/api/harness";
import { COVERAGE_DIMENSIONS } from "@/lib/research-run";
import { useLanguage } from "../../providers/language-context";
import { hostOf } from "./research-format";

const VISIBLE_HOSTS = 6;

interface SourceHost {
  readonly host: string;
  readonly url: string;
  readonly count: number;
}

function sourceHosts(sources: CreativeRun["sources"]): SourceHost[] {
  const hosts = new Map<string, SourceHost>();
  for (const { url } of sources) {
    const host = hostOf(url);
    const current = hosts.get(host);
    hosts.set(host, {
      host,
      url: current?.url ?? url,
      count: (current?.count ?? 0) + 1,
    });
  }
  return [...hosts.values()].sort((a, b) => b.count - a.count);
}

/** How complete the evidence is, what it cannot show, and where it comes from. */
export default function EvidencePanel({
  run,
}: {
  run: CreativeRun;
}): React.ReactNode {
  const { t } = useLanguage();
  const coverage = run.competitiveCoverage;
  const limitations = run.competitiveAnalysis?.limitations ?? [];
  const hosts = sourceHosts(run.sources);
  if (!coverage && !limitations.length && !hosts.length) return null;
  return (
    <section aria-labelledby="research-evidence" className="space-y-4">
      <h2 id="research-evidence" className="text-sm font-semibold">
        {t("Evidence")}
      </h2>
      {coverage && (
        <div className="space-y-3">
          <p className="flex items-baseline justify-between text-sm">
            <span>
              {t("Evidence coverage")} {coverage.score}%
            </span>
            <span className="text-xs text-muted-foreground">
              {t(coverage.label)}
            </span>
          </p>
          <ul className="m-0 list-none space-y-2 p-0">
            {COVERAGE_DIMENSIONS.map((dimension) => {
              const points = coverage.dimensions[dimension.id];
              return (
                <li key={dimension.id}>
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>{t(dimension.label)}</span>
                    <span className="tabular-nums">
                      {points}/{dimension.max}
                    </span>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-foreground/70"
                      style={{ width: `${(points / dimension.max) * 100}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-[11px] leading-4 text-muted-foreground">
            {t("Coverage scores research completeness, not ad performance.")}
          </p>
        </div>
      )}
      {!!limitations.length && (
        <div>
          <h3 className="text-xs font-medium text-muted-foreground">
            {t("Evidence limits")}
          </h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-5 text-muted-foreground">
            {limitations.map((limitation) => (
              <li key={limitation}>{limitation}</li>
            ))}
          </ul>
        </div>
      )}
      {!!hosts.length && (
        <div>
          <h3 className="text-xs font-medium text-muted-foreground">
            {t("Sources")} ({run.sources.length})
          </h3>
          <ul className="m-0 mt-2 flex list-none flex-wrap gap-1.5 p-0">
            {hosts.slice(0, VISIBLE_HOSTS).map((source) => (
              <li key={source.host}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                >
                  {source.host}
                  {source.count > 1 && ` · ${source.count}`}
                </a>
              </li>
            ))}
          </ul>
          {hosts.length > VISIBLE_HOSTS && (
            <details className="mt-2">
              <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
                {t("Show all sources")}
              </summary>
              <ul className="mt-2 max-h-60 list-none space-y-1 overflow-y-auto p-0">
                {run.sources.map((source, index) => (
                  <li
                    key={`${source.url}-${index}`}
                    className="truncate text-[11px]"
                  >
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
                    >
                      {source.title || source.url}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </section>
  );
}
