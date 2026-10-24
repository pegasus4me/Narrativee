"use client";

import { motion } from "motion/react";
import { useLanguage } from "../../providers/language-context";
import { riseIn } from "./scene-motion";
import { DEMO_ADS, DEMO_BRAND } from "./workflow-demo.data";

/** Each selected angle as a Meta feed ad: primary text, visual, headline and button. */
export default function AdsScene(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
      {DEMO_ADS.map((ad, index) => (
        <motion.article
          key={ad.angle}
          {...riseIn(index * 0.25)}
          className={`overflow-hidden rounded-xl bg-white shadow-sm ${index > 0 ? "hidden sm:block" : ""}`}
        >
          <div className="space-y-1.5 px-3 pt-3 pb-2">
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-[#2b2622] text-[11px] font-semibold text-white">
                {DEMO_BRAND.name.slice(0, 1)}
              </span>
              <div className="leading-tight">
                <p className="m-0 text-xs font-semibold text-[#171717]">
                  {DEMO_BRAND.name}
                </p>
                <p className="m-0 text-[10px] text-neutral-500">
                  {t("Sponsored")}
                </p>
              </div>
              <span className="ml-auto rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-500">
                {ad.format}
              </span>
            </div>
            <p className="m-0 line-clamp-2 text-xs text-[#171717]">
              {t(ad.primaryText)}
            </p>
          </div>
          <div
            className={`flex ${ad.aspect} max-h-[220px] w-full flex-col justify-end p-3`}
            style={{ background: ad.background }}
          >
            <span className="font-serif text-xl leading-tight font-semibold text-[#2b2622]">
              {t(ad.headline)}
            </span>
          </div>
          <div className="flex items-center gap-2 bg-neutral-50 px-3 py-2">
            <p className="m-0 min-w-0 flex-1 truncate text-xs font-semibold text-[#171717]">
              {t(ad.headline)}
            </p>
            <span className="rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-[#171717] shadow-sm">
              {t("Shop now")}
            </span>
          </div>
          <p className="m-0 border-t border-neutral-100 px-3 py-1.5 text-[10px] font-medium text-neutral-400">
            {t("Angle: {angle}").replace("{angle}", t(ad.angle))}
          </p>
        </motion.article>
      ))}
    </div>
  );
}
