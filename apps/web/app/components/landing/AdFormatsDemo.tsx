"use client";

import { AnimatePresence, motion } from "motion/react";
import { AD_FORMATS } from "./landing-content";
import { useActivityFeed } from "./use-activity-feed";

/** A looping demo of one angle becoming an ad in each Meta format, side by side. */
export default function AdFormatsDemo(): React.ReactNode {
  const shown = useActivityFeed(AD_FORMATS.length);

  return (
    <div
      aria-hidden="true"
      className="relative flex aspect-[16/10] w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-[#f5f5f5] p-5 dark:bg-black/40 md:gap-4 md:p-6"
    >
      <AnimatePresence initial={false}>
        {AD_FORMATS.slice(0, shown).map((ad) => (
          <motion.div
            key={ad.src}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            style={{ aspectRatio: ad.aspect.replace(":", " / ") }}
            className="relative h-[72%] overflow-hidden rounded-lg"
          >
            {/* Decorative: the wall above already describes these ads. */}
            <img src={ad.src} alt="" className="size-full object-cover" />
            <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
              {ad.aspect}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
