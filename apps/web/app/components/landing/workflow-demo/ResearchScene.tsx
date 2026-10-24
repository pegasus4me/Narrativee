"use client";

import { motion } from "motion/react";
import { EASE_OUT } from "@/lib/ease";
import { useLanguage } from "../../providers/language-context";
import { DEMO_COMPETITOR_ADS } from "./workflow-demo.data";

const RANKED_AT_S = 1.6;

/** Competitor ads arrive, then the ones with the most reach and longevity are ranked. */
export default function ResearchScene(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
      {DEMO_COMPETITOR_ADS.map((ad, index) => {
        const isRanked = ad.rank !== undefined;
        return (
          <motion.div
            key={ad.advertiser}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{
              opacity: [0, 1, isRanked ? 1 : 0.35],
              scale: [0.94, 1, isRanked ? 1.03 : 1],
            }}
            transition={{
              duration: RANKED_AT_S,
              times: [0, 0.25, 1],
              delay: index * 0.08,
              ease: EASE_OUT,
            }}
            className="relative rounded-lg bg-white p-2 shadow-sm"
          >
            <div className="flex items-center gap-1.5">
              <span className="size-4 rounded-full bg-neutral-200" />
              <span className="truncate text-[11px] font-semibold text-[#171717]">
                {ad.advertiser}
              </span>
            </div>
            <div
              className="mt-1.5 flex aspect-[4/3] flex-col justify-end gap-1 rounded-md p-2"
              style={{ background: ad.tint }}
            >
              <span className="h-1.5 w-3/4 rounded-full bg-black/10" />
              <span className="h-1.5 w-1/2 rounded-full bg-black/10" />
            </div>
            <dl className="m-0 mt-2 grid grid-cols-3 gap-1 text-[10px] leading-tight text-neutral-500 sm:text-[11px]">
              <div>
                <dt>{t("Reach")}</dt>
                <dd className="m-0 font-semibold text-[#171717]">{ad.reach}</dd>
              </div>
              <div>
                <dt>{t("Days")}</dt>
                <dd className="m-0 font-semibold text-[#171717]">{ad.days}</dd>
              </div>
              <div>
                <dt>{t("Variants")}</dt>
                <dd className="m-0 font-semibold text-[#171717]">
                  {ad.variants}
                </dd>
              </div>
            </dl>
            {isRanked && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: RANKED_AT_S + (ad.rank ?? 0) * 0.12 }}
                className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-[#171717] text-xs font-semibold text-white"
              >
                {ad.rank}
              </motion.span>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
