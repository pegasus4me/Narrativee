"use client";

import { motion } from "motion/react";
import { useLanguage } from "../../providers/language-context";
import { riseIn } from "./scene-motion";
import { DEMO_BRAND } from "./workflow-demo.data";

const TYPING_STEP_S = 0.06;
const BRAIN_START_S = 0.4 + DEMO_BRAND.website.length * TYPING_STEP_S;

/** The website is typed, then the Brand Brain fills with what was read from it. */
export default function BrandScene(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm shadow-sm">
        <span className="text-neutral-400">https://</span>
        <span className="font-medium text-[#171717]">
          {[...DEMO_BRAND.website].map((char, index) => (
            <motion.span
              key={index}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                duration: 0.01,
                delay: 0.3 + index * TYPING_STEP_S,
              }}
            >
              {char}
            </motion.span>
          ))}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <motion.section
          {...riseIn(BRAIN_START_S)}
          className="rounded-xl bg-white p-3 shadow-sm"
        >
          <h4 className="m-0 text-[11px] font-medium text-neutral-500">
            {t("Colors")}
          </h4>
          <div className="mt-2 flex gap-1.5">
            {DEMO_BRAND.colors.map((color, index) => (
              <motion.span
                key={color}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: BRAIN_START_S + 0.1 + index * 0.08 }}
                className="size-6 rounded-full ring-1 ring-black/5"
                style={{ background: color }}
              />
            ))}
          </div>
        </motion.section>
        <motion.section
          {...riseIn(BRAIN_START_S + 0.15)}
          className="rounded-xl bg-white p-3 shadow-sm"
        >
          <h4 className="m-0 text-[11px] font-medium text-neutral-500">
            {t("Fonts")}
          </h4>
          <p className="m-0 mt-1.5 font-serif text-lg leading-tight text-[#171717]">
            {DEMO_BRAND.fonts[0]}
          </p>
          <p className="m-0 text-xs text-neutral-500">{DEMO_BRAND.fonts[1]}</p>
        </motion.section>
        <motion.section
          {...riseIn(BRAIN_START_S + 0.3)}
          className="col-span-2 rounded-xl bg-white p-3 shadow-sm"
        >
          <h4 className="m-0 text-[11px] font-medium text-neutral-500">
            {t("Tone")}
          </h4>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {DEMO_BRAND.tone.map((word) => (
              <span
                key={word}
                className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-[#171717]"
              >
                {t(word)}
              </span>
            ))}
          </div>
        </motion.section>
      </div>

      <motion.section {...riseIn(BRAIN_START_S + 0.45)}>
        <h4 className="m-0 mb-2 text-[11px] font-medium text-neutral-500">
          {t("Products")}
        </h4>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_BRAND.products.map((product, index) => (
            <motion.div
              key={product.name}
              {...riseIn(BRAIN_START_S + 0.55 + index * 0.1)}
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
          ))}
        </div>
      </motion.section>
    </div>
  );
}
