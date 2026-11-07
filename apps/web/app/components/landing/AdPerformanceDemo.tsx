"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLanguage } from "../providers/language-context";
import { AGENT_AVATARS } from "./agent-avatars";
import { AD_PERFORMANCE, PERFORMANCE_FOLLOW_UP } from "./landing-content";
import { useActivityFeed } from "./use-activity-feed";

const FADE = { duration: 0.35, ease: "easeOut" } as const;
const TOTAL_STEPS = AD_PERFORMANCE.length + PERFORMANCE_FOLLOW_UP.length;

/**
 * A looping demo in two beats: each ad's spend and ROAS come in with the best
 * one marked, then the agents react to those results and plan the next round.
 */
export default function AdPerformanceDemo(): React.ReactNode {
  const { t } = useLanguage();
  const shown = useActivityFeed(TOTAL_STEPS);
  const isAgentPhase = shown > AD_PERFORMANCE.length;

  return (
    <div className="relative flex aspect-[16/10] w-full flex-col justify-center overflow-hidden rounded-xl bg-[#f5f5f5] p-5 dark:bg-black/40 md:p-6">
      {/* The motion is decoration; screen readers get both beats once. */}
      <ul className="sr-only">
        {AD_PERFORMANCE.map((row) => (
          <li key={row.title}>
            {t(row.title)}, {t("Spend")} {row.spend}, ROAS {row.roas}
          </li>
        ))}
        {PERFORMANCE_FOLLOW_UP.map((line) => (
          <li key={line.text}>{t(line.text)}</li>
        ))}
      </ul>
      <AnimatePresence initial={false} mode="wait">
        {isAgentPhase ? (
          <motion.ul
            key="agents"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={FADE}
            className="m-0 flex list-none flex-col gap-3 p-0"
          >
            <AnimatePresence initial={false}>
              {PERFORMANCE_FOLLOW_UP.slice(
                0,
                shown - AD_PERFORMANCE.length,
              ).map((line) => (
                <motion.li
                  key={line.text}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={FADE}
                  className="flex items-center gap-3 text-sm text-[#171717] dark:text-white md:text-base"
                >
                  <img
                    src={AGENT_AVATARS[line.agent]}
                    alt=""
                    width={28}
                    height={28}
                    className="size-7 shrink-0"
                  />
                  <span className="min-w-0">{t(line.text)}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        ) : (
          <motion.ul
            key="dashboard"
            aria-hidden="true"
            exit={{ opacity: 0 }}
            transition={FADE}
            className="m-0 flex list-none flex-col gap-3 p-0"
          >
            <AnimatePresence initial={false}>
              {AD_PERFORMANCE.slice(0, shown).map((row) => (
                <motion.li
                  key={row.title}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={FADE}
                  className="flex items-center gap-3 rounded-xl bg-white p-3 dark:bg-white/[0.06]"
                >
                  <img
                    src={row.src}
                    alt=""
                    className="size-10 shrink-0 rounded-md object-cover md:size-12"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="m-0 truncate text-sm font-medium text-[#171717] dark:text-white md:text-base">
                      {t(row.title)}
                    </p>
                    <p className="m-0 text-xs text-[#525252] dark:text-zinc-400 md:text-sm">
                      {t("Spend")} {row.spend}
                    </p>
                  </div>
                  {row.isWinner && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {t("Winner")}
                    </span>
                  )}
                  <span className="w-12 text-right text-sm font-semibold tabular-nums text-[#171717] dark:text-white md:text-base">
                    {row.roas}
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
