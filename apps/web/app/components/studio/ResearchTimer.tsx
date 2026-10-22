"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "../providers/language-context";

export default function ResearchTimer({ startedAt }: { startedAt: number }) {
  const { t } = useLanguage();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  const elapsed = `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  return (
    <span
      role="timer"
      aria-label={t("Elapsed time")}
      aria-live="off"
      title={t("Elapsed time")}
      className="inline-flex shrink-0 items-center gap-1.5 text-xs tabular-nums text-muted-foreground"
    >
      {elapsed}
    </span>
  );
}
