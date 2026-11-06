"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLanguage } from "../providers/language-context";
import { AD_PERFORMANCE } from "./landing-content";
import { useActivityFeed } from "./use-activity-feed";

/** A looping dashboard demo: each ad's spend and ROAS come in, and the best one is marked as the winner. */
export default function AdPerformanceDemo(): React.ReactNode {
  const { t } = useLanguage();
  const shown = useActivityFeed(AD_PERFORMANCE.length);

  return (
    <div className="relative flex aspect-[16/10] w-full flex-col justify-center overflow-hidden rounded-xl bg-[#f5f5f5] p-5 dark:bg-black/40 md:p-6">
      {/* The motion is decoration; screen readers get every row once. */}
      <ul className="sr-only">
        {AD_PERFORMANCE.map((row) => (
          <li key={row.title}>
            {t(row.title)}, {t("Spend")} {row.spend}, ROAS {row.roas}
          </li>
        ))}
      </ul>
      <ul aria-hidden="true" className="m-0 flex list-none flex-col gap-3 p-0">
        <AnimatePresence initial={false}>
          {AD_PERFORMANCE.slice(0, shown).map((row) => (
            <motion.li
              key={row.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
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
      </ul>
    </div>
  );
}
