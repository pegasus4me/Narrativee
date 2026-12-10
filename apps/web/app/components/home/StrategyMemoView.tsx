"use client";

import type { StrategyMemo } from "@/lib/api/strategist";
import { useLanguage } from "../providers/language-context";

function MemoList({
  title,
  lines,
}: {
  title: string;
  lines: readonly string[];
}): React.ReactNode {
  if (!lines.length) return null;
  return (
    <div className="flex flex-col gap-1">
      <p className="m-0 text-xs font-semibold text-muted-foreground">{title}</p>
      <ul className="m-0 flex list-disc flex-col gap-0.5 pl-4 text-sm text-muted-foreground">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

/** The strategist's running strategy, folded away until the reader opens it. */
export default function StrategyMemoView({
  strategy,
}: {
  strategy: StrategyMemo;
}): React.ReactNode {
  const { t } = useLanguage();
  return (
    <details className="group">
      <summary className="w-fit cursor-pointer text-xs text-muted-foreground hover:text-foreground">
        {t("Your strategy")}
      </summary>
      <div className="mt-2 flex flex-col gap-3">
        <p className="m-0 text-sm text-foreground">{strategy.summary}</p>
        <MemoList title={t("What we learned")} lines={strategy.learnings} />
        <MemoList title={t("Watching")} lines={strategy.watching} />
      </div>
    </details>
  );
}
