"use client";

import { motion } from "motion/react";
import { useLanguage } from "../../providers/language-context";
import { riseIn } from "./scene-motion";
import { DEMO_ANGLES } from "./workflow-demo.data";

const DECISIONS_START_S = 1.1;
const DECISION_STEP_S = 0.5;

/** Proposed angles, each tied to the competitor ad behind it, selected or rejected one by one. */
export default function AnglesScene(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="space-y-2.5">
      {DEMO_ANGLES.map((angle, index) => {
        const decidedAt = DECISIONS_START_S + index * DECISION_STEP_S;
        return (
          <motion.article
            key={angle.title}
            {...riseIn(index * 0.12)}
            className="rounded-xl bg-white p-3 shadow-sm"
          >
            <motion.div
              animate={angle.isSelected ? undefined : { opacity: 0.45 }}
              transition={{ delay: decidedAt }}
              className="flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <h4 className="m-0 text-sm font-semibold text-[#171717]">
                  {t(angle.title)}
                </h4>
                <p className="m-0 mt-0.5 text-xs text-neutral-600">
                  {t(angle.hook)}
                </p>
                <p className="m-0 mt-1.5 text-[11px] text-neutral-400">
                  {t("Based on")} {angle.source}
                </p>
              </div>
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: decidedAt }}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  angle.isSelected
                    ? "bg-[#171717] text-white"
                    : "bg-neutral-100 text-neutral-500"
                }`}
              >
                {t(angle.isSelected ? "Selected" : "Rejected")}
              </motion.span>
            </motion.div>
          </motion.article>
        );
      })}
    </div>
  );
}
