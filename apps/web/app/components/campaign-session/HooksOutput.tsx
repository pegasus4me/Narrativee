"use client";

import type { CreativeRun } from "@/lib/api/harness";
import { useLanguage } from "../providers/language-context";

// The best few per bet say how it chose; the rest stay on the angle in the Studio.
const HOOKS_SHOWN = 3;

/** Each bet's best-scored hooks, with the one its ad uses marked. */
export default function HooksOutput({
  run,
}: {
  run: CreativeRun;
}): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="space-y-3">
      {(run.proposals?.angles ?? []).map((angle, index) => {
        const options = [
          ...(angle.hookOptions ?? [
            { text: angle.hook, score: 0, reason: "" },
          ]),
        ]
          .sort((a, b) => b.score - a.score)
          .slice(0, HOOKS_SHOWN);
        return (
          <div key={angle.id}>
            <p className="m-0 text-xs text-muted-foreground">
              {t("Bet")} {index + 1} · {angle.title}
            </p>
            <ul className="m-0 list-none space-y-1 p-0">
              {options.map((option) => {
                const isUsed = option.text === angle.hook;
                return (
                  <li
                    key={option.text}
                    className="flex gap-3 text-sm leading-6"
                  >
                    <span className="w-8 shrink-0 text-xs leading-6 tabular-nums text-muted-foreground">
                      {option.score ? `${option.score}/5` : "·"}
                    </span>
                    <span
                      className={
                        isUsed ? "text-foreground" : "text-muted-foreground"
                      }
                    >
                      {option.text}
                      {isUsed && (
                        <span className="ml-2 text-xs font-semibold text-muted-foreground">
                          {t("Used in the ad")}
                        </span>
                      )}
                      {option.reason && (
                        <span className="block text-xs text-muted-foreground">
                          {option.reason}
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
