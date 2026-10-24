"use client";

import type { ReactNode } from "react";
import type { CreativePerformanceReport } from "@/lib/api/meta";
import PerformanceTrendChart from "./PerformanceTrendChart";

const DAY_MS = 86_400_000;

/** A flat zero series so the chart keeps its shape before any Meta data exists. */
function emptyDaily(days: number): CreativePerformanceReport["daily"] {
  const today = Date.now();
  return Array.from({ length: days }, (_, index) => ({
    date: new Date(today - (days - 1 - index) * DAY_MS)
      .toISOString()
      .slice(0, 10),
    spend: 0,
    purchases: 0,
    purchaseValue: 0,
  }));
}

/** Greyed-out zero trend chart with a centered message, shown until there is spend. */
export default function EmptyPerformanceChart({
  days,
  title,
  description,
  action,
}: {
  days: number;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="relative">
      <div className="pointer-events-none opacity-40">
        <PerformanceTrendChart daily={emptyDaily(days)} currency={null} />
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-1 max-w-xs text-xs text-muted-foreground">
          {description}
        </p>
        {action}
      </div>
    </div>
  );
}
