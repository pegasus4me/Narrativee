"use client";

import type { CreativeRun } from "@/lib/api/harness";
import { useLanguage } from "../providers/language-context";

type Research = NonNullable<CreativeRun["productResearch"]>;
type Source = keyof Research["read"];

const SOURCE_LABELS: Readonly<Record<Source, string>> = {
  trustpilot: "Trustpilot",
  amazon: "Amazon",
  reddit: "Reddit",
  tiktok: "TikTok",
};
const SOURCES = Object.keys(SOURCE_LABELS) as Source[];

/** Every review and comment the run kept, across sources. */
export function voicesRead(run: CreativeRun): number {
  const read = run.productResearch?.read;
  return read ? SOURCES.reduce((sum, source) => sum + read[source], 0) : 0;
}

/** Where the strategist read buyers: how many reviews and comments per source, the search, and what it could not read. */
export default function VoicesRead({
  research,
}: {
  research: Research;
}): React.ReactNode {
  const { t } = useLanguage();
  const read = SOURCES.filter((source) => research.read[source] > 0);
  return (
    <div className="space-y-1 text-xs text-muted-foreground">
      <p className="m-0">
        {read
          .map(
            (source) =>
              `${SOURCE_LABELS[source]} ${research.read[source].toLocaleString()}`,
          )
          .join(" · ")}
        {research.query && ` · ${t("searched")} “${research.query}”`}
      </p>
      {research.failed.length > 0 && (
        <p className="m-0">
          {t("Could not read")}:{" "}
          {research.failed.map((source) => SOURCE_LABELS[source]).join(", ")}
        </p>
      )}
    </div>
  );
}
