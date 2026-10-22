"use client";

import { useEffect, useRef, useState } from "react";
import type { CreativePerformanceReport } from "@/lib/api/meta";
import { useLanguage } from "../../providers/language-context";
import { formatDay, formatMoney } from "./format-metrics";

const HEIGHT = 220;
const PADDING = { top: 12, right: 72, bottom: 28, left: 56 };
const GRID_STEPS = 4;
const LABEL_MIN_GAP = 14;

const SERIES = [
  { key: "spend", label: "Spend", color: "var(--series-spend)" },
  { key: "purchaseValue", label: "Revenue", color: "var(--series-revenue)" },
] as const;

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry?.contentRect.width ?? 0),
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

// Picks a round tick step so the top gridline sits just above the highest value.
function niceMax(value: number): number {
  if (value <= 0) return GRID_STEPS;
  const rawStep = value / GRID_STEPS;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = NICE_STEPS.find((n) => n * magnitude >= rawStep) ?? 10;
  return step * magnitude * GRID_STEPS;
}

/** Daily spend vs Meta-attributed revenue on one money axis, with a crosshair tooltip. */
export default function PerformanceTrendChart({
  daily,
  currency,
}: {
  daily: CreativePerformanceReport["daily"];
  currency: string | null;
}) {
  const { t } = useLanguage();
  const { ref, width } = useWidth();
  const [hovered, setHovered] = useState<number | null>(null);
  const plotWidth = Math.max(width - PADDING.left - PADDING.right, 1);
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const yMax = niceMax(
    Math.max(...daily.flatMap((day) => [day.spend, day.purchaseValue]), 0),
  );
  const x = (index: number) =>
    PADDING.left +
    (daily.length > 1
      ? (index / (daily.length - 1)) * plotWidth
      : plotWidth / 2);
  const y = (value: number) =>
    PADDING.top + plotHeight - (value / yMax) * plotHeight;
  const last = daily.length - 1;
  const endLabels = SERIES.map((series) => ({
    ...series,
    y: y(daily[last]?.[series.key] ?? 0),
  }));
  // Nudge end labels apart when the two lines finish close together.
  const [first, second] = endLabels;
  if (first && second && Math.abs(first.y - second.y) < LABEL_MIN_GAP) {
    const middle = (first.y + second.y) / 2;
    const upper = first.y <= second.y ? first : second;
    const lower = upper === first ? second : first;
    upper.y = middle - LABEL_MIN_GAP / 2;
    lower.y = middle + LABEL_MIN_GAP / 2;
  }
  const point = hovered === null ? null : daily[hovered];

  return (
    // Spend/revenue hues validated for CVD separation and 3:1 contrast on the light and dark surfaces.
    <figure className="space-y-3 [--series-revenue:#eb6834] [--series-spend:#2a78d6] dark:[--series-revenue:#d95926] dark:[--series-spend:#3987e5]">
      <figcaption className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        {SERIES.map((series) => (
          <span key={series.key} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-0.5 w-4 rounded-full"
              style={{ background: series.color }}
            />
            {t(series.label)}
          </span>
        ))}
      </figcaption>
      <div ref={ref} className="relative">
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={t("Daily spend and revenue")}
            onPointerLeave={() => setHovered(null)}
            onPointerMove={(event) => {
              const left = event.currentTarget.getBoundingClientRect().left;
              const ratio = (event.clientX - left - PADDING.left) / plotWidth;
              setHovered(Math.min(Math.max(Math.round(ratio * last), 0), last));
            }}
          >
            {Array.from({ length: GRID_STEPS + 1 }, (_, step) => {
              const value = (yMax / GRID_STEPS) * step;
              return (
                <g key={step}>
                  <line
                    x1={PADDING.left}
                    x2={PADDING.left + plotWidth}
                    y1={y(value)}
                    y2={y(value)}
                    stroke="var(--border)"
                    strokeWidth={1}
                  />
                  <text
                    x={PADDING.left - 8}
                    y={y(value)}
                    textAnchor="end"
                    dominantBaseline="middle"
                    className="fill-muted-foreground text-[11px]"
                  >
                    {formatMoney(value, currency)}
                  </text>
                </g>
              );
            })}
            {[0, Math.floor(last / 2), last]
              .filter((index, position, all) => all.indexOf(index) === position)
              .map((index) => (
                <text
                  key={index}
                  x={x(index)}
                  y={HEIGHT - 8}
                  textAnchor={
                    index === 0 ? "start" : index === last ? "end" : "middle"
                  }
                  className="fill-muted-foreground text-[11px]"
                >
                  {daily[index] && formatDay(daily[index].date)}
                </text>
              ))}
            {SERIES.map((series) => (
              <polyline
                key={series.key}
                fill="none"
                stroke={series.color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                points={daily
                  .map((day, index) => `${x(index)},${y(day[series.key])}`)
                  .join(" ")}
              />
            ))}
            {endLabels.map((label) => (
              <text
                key={label.key}
                x={PADDING.left + plotWidth + 8}
                y={label.y}
                dominantBaseline="middle"
                className="fill-foreground text-[11px]"
              >
                {t(label.label)}
              </text>
            ))}
            {hovered !== null && (
              <g pointerEvents="none">
                <line
                  x1={x(hovered)}
                  x2={x(hovered)}
                  y1={PADDING.top}
                  y2={PADDING.top + plotHeight}
                  stroke="var(--muted-foreground)"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                {SERIES.map((series) => (
                  <circle
                    key={series.key}
                    cx={x(hovered)}
                    cy={y(daily[hovered]?.[series.key] ?? 0)}
                    r={4}
                    fill={series.color}
                    stroke="var(--background)"
                    strokeWidth={2}
                  />
                ))}
              </g>
            )}
          </svg>
        )}
        {point && hovered !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-lg border border-border bg-background px-3 py-2 text-xs shadow-sm"
            style={{
              left: Math.min(x(hovered) + 12, Math.max(width - 160, 0)),
            }}
          >
            <p className="mb-1 font-medium text-foreground">
              {formatDay(point.date)}
            </p>
            {SERIES.map((series) => (
              <p
                key={series.key}
                className="flex items-center justify-between gap-4 text-muted-foreground"
              >
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ background: series.color }}
                  />
                  {t(series.label)}
                </span>
                <span className="tabular-nums text-foreground">
                  {formatMoney(point[series.key], currency)}
                </span>
              </p>
            ))}
            <p className="flex justify-between gap-4 text-muted-foreground">
              {t("Purchases")}
              <span className="tabular-nums text-foreground">
                {point.purchases}
              </span>
            </p>
          </div>
        )}
      </div>
    </figure>
  );
}
