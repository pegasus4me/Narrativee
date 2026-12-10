"use client";

import type { CreativeAngle } from "@/lib/api/harness";
import { useLanguage } from "../../providers/language-context";

const MAX_SCORE = 5;

/** The hooks the strategist weighed for an angle, best first, with the one the ad uses marked. */
export default function HooksConsidered({
  angle,
}: {
  angle: CreativeAngle;
}): React.ReactNode {
  const { t } = useLanguage();
  const options = [...(angle.hookOptions ?? [])].sort(
    (a, b) => b.score - a.score,
  );
  if (!options.length) return null;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground">
        {t("Hooks considered")} ({options.length})
      </summary>
      <ol className="m-0 mt-2 list-none space-y-2 p-0">
        {options.map((option) => {
          const isUsed = option.text === angle.hook;
          return (
            <li key={option.text} className="text-xs leading-5">
              <p className="m-0 flex items-baseline gap-2">
                <span className={isUsed ? "font-semibold" : "text-foreground"}>
                  “{option.text}”
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {option.score}/{MAX_SCORE}
                </span>
                {isUsed && (
                  <span className="shrink-0 rounded-full bg-muted px-2 text-[11px]">
                    {t("Used in the ad")}
                  </span>
                )}
              </p>
              <p className="m-0 text-muted-foreground">{option.reason}</p>
            </li>
          );
        })}
      </ol>
    </details>
  );
}
