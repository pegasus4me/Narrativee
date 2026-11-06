"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLanguage } from "../providers/language-context";
import { AGENT_AVATARS } from "./agent-avatars";
import type { ActivityLine } from "./landing-content";
import { useActivityFeed } from "./use-activity-feed";

const VISIBLE_LINES = 6;
const MUTED_OPACITY = 0.5;
// Without an avatar, each line sits on a soft background of its own.
const TEXT_PILL_CLASS = "rounded-xl bg-white px-4 py-2 dark:bg-white/[0.06]";

/** A looping, live-looking feed of the agents at work, one line after another, in place of a screenshot. */
export default function ActivityFeedDemo({
  lines,
  hasAvatars = true,
}: {
  readonly lines: readonly ActivityLine[];
  /** Hide the agent avatars for feeds that are not the agents talking. */
  readonly hasAvatars?: boolean;
}): React.ReactNode {
  const { t } = useLanguage();
  const shown = useActivityFeed(lines.length);
  const firstVisible = Math.max(0, shown - VISIBLE_LINES);

  return (
    <div className="relative flex aspect-[16/10] w-full flex-col justify-end overflow-hidden rounded-xl bg-[#f5f5f5] p-5 dark:bg-black/40 md:p-6">
      {/* The motion is decoration; screen readers get the whole feed once. */}
      <ul className="sr-only">
        {lines.map((line, index) => (
          // Index key: the feed repeats lines, so no text is unique.
          <li key={index}>{t(line.text)}</li>
        ))}
      </ul>
      <ul
        aria-hidden="true"
        className="m-0 flex list-none flex-col gap-3 p-0 [mask-image:linear-gradient(to_bottom,transparent,black_30%)]"
      >
        <AnimatePresence initial={false} mode="popLayout">
          {lines.slice(firstVisible, shown).map((line, offset) => (
            <motion.li
              key={firstVisible + offset}
              layout
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: line.muted ? MUTED_OPACITY : 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="flex items-center gap-3 text-sm text-[#171717] dark:text-white md:text-base"
            >
              {hasAvatars && (
                <img
                  src={AGENT_AVATARS[line.agent]}
                  alt=""
                  width={28}
                  height={28}
                  className="size-7 shrink-0"
                />
              )}
              <span className={`min-w-0 ${hasAvatars ? "" : TEXT_PILL_CLASS}`}>
                {t(line.text)}
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
