"use client";

import { Check } from "lucide-react";
import BrandLogo from "../components/commons/BrandLogo";
import { useLanguage } from "../components/providers/language-context";
import {
  COMPARISON_COLUMNS,
  COMPARISON_ROWS,
  STARTER_PRICE_TOKEN,
} from "./comparisonData";
import { pricingPlans } from "./pricingData";

const STARTER_PRICE = String(pricingPlans[0].monthlyPrice);
const CELL_CLASS = "px-5 py-5 align-middle leading-snug md:px-6";
/** Text sizes for the section title, column headers, row titles and cells. */
interface ComparisonTextSizes {
  readonly title: string;
  readonly columnHeader: string;
  readonly rowTitle: string;
  readonly cell: string;
}

const DEFAULT_SIZES: ComparisonTextSizes = {
  title: "text-[34px] md:text-[48px]",
  columnHeader: "text-[13px]",
  rowTitle: "text-[15px]",
  cell: "text-[15px]",
};

// The landing page sets everything larger, with the title matching its other section titles.
const LARGE_SIZES: ComparisonTextSizes = {
  title: "text-[48px] md:text-[88px]",
  columnHeader: "text-[15px] md:text-[16px]",
  rowTitle: "text-[18px] md:text-[21px]",
  cell: "text-[17px] md:text-[18px]",
};

const DIVIDER_CLASS = "border-t border-black/[0.06] dark:border-white/[0.08]";
const HIGHLIGHT_CLASS = "bg-[#171717] text-white dark:bg-[#2a2a2a]";

/** Compares an agency, a freelancer, Superside and Kimp with Narrativee, row by row. `className` sets the section's width and spacing; `isLarge` uses the larger landing page text sizes. */
export default function PricingComparison({
  className = "mx-auto mt-24 w-full md:mt-32",
  isLarge = false,
}: {
  className?: string;
  isLarge?: boolean;
}): React.ReactNode {
  const { t } = useLanguage();
  const sizes = isLarge ? LARGE_SIZES : DEFAULT_SIZES;

  return (
    <section aria-labelledby="comparison-title" className={className}>
      <h2
        id="comparison-title"
        className={`m-0 text-center font-medium leading-[1.05] tracking-[-0.04em] ${sizes.title}`}
      >
        {t("How Narrativee compares")}
      </h2>
      <div className="mt-10 overflow-x-auto rounded-3xl bg-[#f7f7f7] dark:bg-[#1a1a1a] p-3 md:mt-14 md:p-4">
        <table className="w-full min-w-[980px] border-separate border-spacing-0 text-left">
          <thead>
            <tr>
              <td className={CELL_CLASS} />
              {COMPARISON_COLUMNS.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`${CELL_CLASS} ${sizes.columnHeader} font-semibold uppercase tracking-[0.06em] text-[#8a8a8a] dark:text-zinc-500`}
                >
                  {column.isTranslated ? t(column.label) : column.label}
                </th>
              ))}
              <th
                scope="col"
                className={`${CELL_CLASS} ${HIGHLIGHT_CLASS} rounded-t-2xl`}
              >
                <BrandLogo compact />
              </th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON_ROWS.map((row, index) => (
              <tr key={row.label}>
                <th
                  scope="row"
                  className={`${CELL_CLASS} ${DIVIDER_CLASS} ${sizes.rowTitle} font-semibold`}
                >
                  {t(row.label)}
                </th>
                {COMPARISON_COLUMNS.map((column) => (
                  <td
                    key={column.key}
                    className={`${CELL_CLASS} ${DIVIDER_CLASS} ${sizes.cell} text-[#6b6b6b] dark:text-zinc-400`}
                  >
                    {t(row[column.key])}
                  </td>
                ))}
                <td
                  className={`${CELL_CLASS} ${HIGHLIGHT_CLASS} ${sizes.cell} border-t border-white/10 font-medium ${index === COMPARISON_ROWS.length - 1 ? "rounded-b-2xl" : ""}`}
                >
                  <span className="flex items-center gap-3">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/15">
                      <Check size={12} strokeWidth={3} aria-hidden="true" />
                    </span>
                    {t(row.narrativee).replace(
                      STARTER_PRICE_TOKEN,
                      STARTER_PRICE,
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="m-0 mt-4 text-center text-sm text-[#8a8a8a]">
        {t(
          "Figures for the alternatives are estimates from public sources, not quotes.",
        )}
      </p>
    </section>
  );
}
