"use client";

import { useLanguage } from "../providers/language-context";
import type { StrategistLine } from "./session-steps";

/** What the strategist makes of the step it just finished. */
export default function StrategistSays({
  line,
}: {
  line: StrategistLine;
}): React.ReactNode {
  const { t } = useLanguage();
  const text =
    line.kind === "insight"
      ? t("What stands out from your customers: {insight}").replace(
          "{insight}",
          line.insight,
        )
      : line.kind === "opening"
        ? t("The opening I see: {opening}. Here's what I'd test.").replace(
            "{opening}",
            line.opening.replace(/[.!]$/, ""),
          )
        : t(
            "{n} ads, one per bet. They're in your library, ready to download.",
          ).replace("{n}", String(line.adCount));
  return <li className="text-sm leading-6 text-foreground">{text}</li>;
}
