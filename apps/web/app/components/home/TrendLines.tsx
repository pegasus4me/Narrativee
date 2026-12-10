"use client";

import type { TrendPoint } from "./home-campaigns.types";
import { buildTrendPaths } from "./trend-paths";

/** Revenue as a solid line and spend as a dashed one, on a shared axis. Draws nothing without two points of data. */
export default function TrendLines({
  points,
  width,
  height,
  label,
  className,
}: {
  points: readonly TrendPoint[];
  /** Drawing size in SVG units; the rendered size comes from `className`. */
  width: number;
  height: number;
  label: string;
  className?: string;
}): React.ReactNode {
  const paths = buildTrendPaths(points, width, height);
  if (!paths) return null;

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
      className={`overflow-visible ${className ?? ""}`}
      preserveAspectRatio="none"
      fill="none"
    >
      <polyline
        points={paths.spend}
        className="stroke-muted-foreground"
        strokeWidth={1.5}
        strokeDasharray="3 3"
        vectorEffect="non-scaling-stroke"
      />
      <polyline
        points={paths.revenue}
        className="stroke-foreground"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
