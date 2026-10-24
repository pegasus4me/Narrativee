"use client";

import { motion } from "motion/react";
import { useLanguage } from "../../providers/language-context";
import { riseIn } from "./scene-motion";
import {
  DEMO_BRAND,
  DEMO_CAMPAIGN,
  DEMO_OBJECTIVES,
} from "./workflow-demo.data";

const OBJECTIVE_PICKED_S = 0.8;
const PRODUCT_PICKED_S = 1.5;

/** The whole brief: an objective, a product, and optional market and offer. */
export default function CampaignScene(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="space-y-4">
      <motion.section {...riseIn()}>
        <h4 className="m-0 mb-2 text-xs font-medium text-neutral-500">
          {t("What is this campaign for?")}
        </h4>
        <div className="grid grid-cols-2 gap-2">
          {DEMO_OBJECTIVES.map((objective) => {
            const isPicked = objective === DEMO_CAMPAIGN.objective;
            return (
              <motion.div
                key={objective}
                initial={{ boxShadow: "0 0 0 1px rgba(0,0,0,0.06)" }}
                animate={
                  isPicked ? { boxShadow: "0 0 0 2px #171717" } : undefined
                }
                transition={{ delay: OBJECTIVE_PICKED_S, duration: 0.2 }}
                className="rounded-xl bg-white px-3 py-2.5 text-sm font-medium text-[#171717]"
              >
                {t(objective)}
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      <motion.section {...riseIn(1.1)}>
        <h4 className="m-0 mb-2 text-xs font-medium text-neutral-500">
          {t("Product to advertise")}
        </h4>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_BRAND.products.map((product) => {
            const isPicked = product.name === DEMO_CAMPAIGN.product;
            return (
              <motion.div
                key={product.name}
                animate={
                  isPicked
                    ? { boxShadow: "0 0 0 2px #171717" }
                    : { opacity: 0.55 }
                }
                transition={{ delay: PRODUCT_PICKED_S, duration: 0.2 }}
                className="rounded-lg bg-white p-1.5 shadow-sm"
              >
                <div
                  className="h-12 rounded-md sm:h-16"
                  style={{ background: product.tint }}
                />
                <p className="m-0 mt-1.5 truncate text-[11px] font-medium text-[#171717]">
                  {t(product.name)}
                </p>
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      <motion.div {...riseIn(1.9)} className="flex flex-wrap gap-1.5">
        {DEMO_CAMPAIGN.details.map((detail) => (
          <span
            key={detail}
            className="rounded-full bg-white px-2.5 py-1 text-xs text-neutral-600 shadow-sm"
          >
            {t(detail)}
          </span>
        ))}
      </motion.div>
    </div>
  );
}
