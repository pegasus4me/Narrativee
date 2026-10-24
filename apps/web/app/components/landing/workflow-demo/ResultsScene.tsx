"use client";

import { motion } from "motion/react";
import { useLanguage } from "../../providers/language-context";
import { riseIn } from "./scene-motion";
import { DEMO_ADS, DEMO_RESULTS } from "./workflow-demo.data";

/** Results synced from the connected Meta ad account, one row per creative. */
export default function ResultsScene(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <motion.div
      {...riseIn()}
      className="overflow-hidden rounded-xl bg-white shadow-sm"
    >
      <table className="w-full border-collapse text-left text-xs sm:text-sm">
        <thead className="text-[11px] text-neutral-500">
          <tr>
            <th className="px-3 py-2.5 font-medium">{t("Creative")}</th>
            <th className="px-2 py-2.5 font-medium">{t("Spend")}</th>
            <th className="px-2 py-2.5 font-medium">{t("Purchases")}</th>
            <th className="px-3 py-2.5 font-medium">ROAS</th>
          </tr>
        </thead>
        <tbody>
          {DEMO_RESULTS.map((row, index) => (
            <motion.tr
              key={row.creative}
              {...riseIn(0.3 + index * 0.2)}
              className="border-t border-neutral-100 text-[#171717]"
            >
              <td className="px-3 py-3">
                <div className="flex items-center gap-2">
                  <span
                    className="size-8 shrink-0 rounded-md"
                    style={{ background: DEMO_ADS[index]?.background }}
                  />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {t(row.creative)}
                    </span>
                    {row.isBest && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1.2 }}
                        className="mt-0.5 inline-block rounded-full bg-[#171717] px-2 py-0.5 text-[10px] font-semibold text-white"
                      >
                        {t("Best ROAS")}
                      </motion.span>
                    )}
                  </span>
                </div>
              </td>
              <td className="px-2 py-3 tabular-nums">{row.spend}</td>
              <td className="px-2 py-3 tabular-nums">{row.purchases}</td>
              <td className="px-3 py-3 font-semibold tabular-nums">
                {row.roas}
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </motion.div>
  );
}
