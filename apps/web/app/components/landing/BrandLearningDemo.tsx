"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLanguage } from "../providers/language-context";
import { BRAND_FINDINGS, BRAND_LEARNING_URL } from "./landing-content";
import { useActivityFeed } from "./use-activity-feed";

const FADE = { duration: 0.35, ease: "easeOut" } as const;

/** A looping demo of the Brand Brain reading a website and the findings landing one by one. */
export default function BrandLearningDemo(): React.ReactNode {
  const { t } = useLanguage();
  const shown = useActivityFeed(BRAND_FINDINGS.length + 1);
  const isReady = shown > BRAND_FINDINGS.length;

  return (
    <div className="relative flex aspect-[16/10] w-full flex-col justify-center gap-4 overflow-hidden rounded-xl bg-[#f5f5f5] p-5 dark:bg-black/40 md:p-6">
      {/* The motion is decoration; screen readers get every finding once. */}
      <ul className="sr-only">
        {BRAND_FINDINGS.map((finding) => (
          <li key={finding.label}>
            {t(finding.label)}:{" "}
            {finding.kind === "text"
              ? t(finding.value)
              : finding.colors.join(", ")}
          </li>
        ))}
      </ul>
      <div
        aria-hidden="true"
        className="flex items-center justify-between gap-3 rounded-full bg-white px-4 py-2 text-sm dark:bg-white/[0.06] md:text-base"
      >
        <span className="truncate font-medium text-[#171717] dark:text-white">
          {BRAND_LEARNING_URL}
        </span>
        <span className="flex shrink-0 items-center gap-2 text-xs text-[#525252] dark:text-zinc-400 md:text-sm">
          <span
            className={`size-2 rounded-full ${isReady ? "bg-emerald-500" : "animate-pulse bg-amber-400"}`}
          />
          {t(isReady ? "Brand Brain ready" : "Reading your website…")}
        </span>
      </div>
      <ul aria-hidden="true" className="m-0 flex list-none flex-col gap-2 p-0">
        <AnimatePresence initial={false}>
          {BRAND_FINDINGS.slice(0, shown).map((finding) => (
            <motion.li
              key={finding.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={FADE}
              className="flex items-center justify-between gap-4 rounded-xl bg-white px-4 py-3 dark:bg-white/[0.06]"
            >
              <p className="m-0 shrink-0 text-xs text-[#525252] dark:text-zinc-400 md:text-sm">
                {t(finding.label)}
              </p>
              {finding.kind === "palette" ? (
                <div className="flex gap-1.5">
                  {finding.colors.map((color) => (
                    <span
                      key={color}
                      style={{ backgroundColor: color }}
                      className="size-6 rounded-full ring-1 ring-black/10 dark:ring-white/20 md:size-7"
                    />
                  ))}
                </div>
              ) : (
                <p className="m-0 text-right text-sm font-medium leading-snug text-[#171717] dark:text-white md:text-base">
                  {t(finding.value)}
                </p>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
