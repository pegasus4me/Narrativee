"use client";

import BrandFavicon from "@/app/components/workspace/BrandFavicon";
import { useLanguage } from "@/app/components/providers/language-context";
import type { Brand } from "@/lib/api/brands";

interface HomeBrandSummaryProps {
  brand: Brand;
  campaignCount: number;
  creativeCount: number;
}

/** Brand chip and workspace counts shown under the Home greeting. */
export default function HomeBrandSummary({
  brand,
  campaignCount,
  creativeCount,
}: HomeBrandSummaryProps) {
  const { t } = useLanguage();
  const stats = [
    {
      count: campaignCount,
      label: campaignCount === 1 ? "campaign" : "campaigns",
    },
    {
      count: creativeCount,
      label: creativeCount === 1 ? "creative" : "creatives",
    },
  ];

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
      <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-1.5 pr-3 font-medium text-foreground">
        <span className="flex size-5 items-center justify-center rounded-full bg-muted">
          <BrandFavicon url={brand.url} name={brand.name} size={14} />
        </span>
        {brand.name}
      </span>
      {stats.map(({ count, label }) => (
        <span
          key={label}
          className="inline-flex items-center gap-1 px-1.5 text-muted-foreground"
        >
          <span className="font-semibold tabular-nums text-foreground">
            {count}
          </span>
          {t(label)}
        </span>
      ))}
    </div>
  );
}
