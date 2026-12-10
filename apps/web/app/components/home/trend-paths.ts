import type { PerformanceMetrics } from "@/lib/api/meta";
import type { TrendPoint } from "./home-campaigns.types";

/** SVG polyline `points` for each line of a campaign's trend. */
export interface TrendPaths {
  readonly revenue: string;
  readonly spend: string;
}

const EDGE_PADDING = 2;

/** Scales both lines to one shared axis; returns null when there is nothing to draw. */
export function buildTrendPaths(
  points: readonly TrendPoint[],
  width: number,
  height: number,
): TrendPaths | null {
  const peak = Math.max(...points.flatMap((p) => [p.spend, p.revenue]), 0);
  if (points.length < 2 || peak === 0) return null;

  const usableHeight = height - EDGE_PADDING * 2;
  const x = (index: number): number => (index / (points.length - 1)) * width;
  const y = (value: number): number =>
    EDGE_PADDING + usableHeight - (value / peak) * usableHeight;
  const line = (pick: (point: TrendPoint) => number): string =>
    points
      .map(
        (point, index) => `${x(index).toFixed(1)},${y(pick(point)).toFixed(1)}`,
      )
      .join(" ");

  return { revenue: line((p) => p.revenue), spend: line((p) => p.spend) };
}

/** Maps a Meta report's daily rows to trend points. */
export function toTrendPoints(
  daily: readonly ({ date: string } & PerformanceMetrics)[],
): TrendPoint[] {
  return daily.map((day) => ({
    date: day.date,
    spend: day.spend,
    revenue: day.purchaseValue,
  }));
}
