"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLanguage } from "../providers/language-context";
import { ANGLE_PROPOSALS } from "./landing-content";
import { useActivityFeed } from "./use-activity-feed";

/** A looping demo of the agents proposing angles one by one, each with the competitor ads it came from. */
export default function AngleProposalsDemo(): React.ReactNode {
  const { t } = useLanguage();
  const shown = useActivityFeed(ANGLE_PROPOSALS.length);

  return (
    <div className="relative flex aspect-[16/10] w-full flex-col justify-center overflow-hidden rounded-xl bg-[#f5f5f5] p-5 dark:bg-black/40 md:p-6">
      {/* The motion is decoration; screen readers get every angle once. */}
      <ul className="sr-only">
        {ANGLE_PROPOSALS.map((angle) => (
          <li key={angle.title}>
            {t(angle.title)}, {t(angle.source)}
          </li>
        ))}
      </ul>
      <ul aria-hidden="true" className="m-0 flex list-none flex-col gap-3 p-0">
        <AnimatePresence initial={false}>
          {ANGLE_PROPOSALS.slice(0, shown).map((angle) => (
            <motion.li
              key={angle.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="flex items-center justify-between gap-3 rounded-xl bg-white p-4 dark:bg-white/[0.06]"
            >
              <div className="min-w-0">
                <p className="m-0 text-sm font-medium text-[#171717] dark:text-white md:text-base">
                  {t(angle.title)}
                </p>
                <p className="m-0 mt-1 text-xs text-[#525252] dark:text-zinc-400 md:text-sm">
                  {t(angle.source)}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#171717] px-3 py-1 text-xs font-medium text-white dark:bg-white dark:text-[#171717]">
                {t("Approve")}
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
