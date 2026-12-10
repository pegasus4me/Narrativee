"use client";

import { useLanguage } from "../../providers/language-context";
import { REST_DOT, REST_STROKE, SERIES_DOT, SERIES_STROKE } from "./chart-colors";

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Surface gap between segments, in the 100-unit viewBox. */
const SEGMENT_GAP = 1.5;

/** One part of the whole; `detail` and `note` are printed in the legend. */
export interface DonutSlice {
  readonly label: string;
  readonly count: number;
  readonly detail?: string;
  readonly note?: string;
}

interface DonutChartProps {
  readonly title: string;
  /** Parts that add up to at most `total`, largest first. */
  readonly slices: readonly DonutSlice[];
  readonly total: number;
}

interface Segment extends DonutSlice {
  readonly stroke: string;
  readonly dot: string;
  readonly start: number;
}

/** Keeps the first slots in fixed order and folds the rest into one "Other" share. */
function toSegments(
  slices: readonly DonutSlice[],
  other: string,
): readonly Segment[] {
  const kept = slices.slice(0, SERIES_STROKE.length);
  const folded = slices.slice(SERIES_STROKE.length);
  const parts: readonly DonutSlice[] = folded.length
    ? [
        ...kept,
        {
          label: other,
          count: folded.reduce((sum, slice) => sum + slice.count, 0),
        },
      ]
    : kept;
  let start = 0;
  return parts.map((part, index) => {
    const segment = {
      ...part,
      stroke: SERIES_STROKE[index] ?? REST_STROKE,
      dot: SERIES_DOT[index] ?? REST_DOT,
      start,
    };
    start += part.count;
    return segment;
  });
}

/** Donut of how the selected ads split across one dimension, with a labelled legend. */
export default function DonutChart({
  title,
  slices,
  total,
}: DonutChartProps): React.ReactNode {
  const { t } = useLanguage();
  if (!slices.length || !total) return null;
  const segments = toSegments(slices, t("Other"));
  const arc = (count: number) =>
    Math.max(0, (count / total) * CIRCUMFERENCE - SEGMENT_GAP);
  return (
    <figure className="m-0 rounded-xl border border-border bg-background p-4">
      <figcaption className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t(title)}
      </figcaption>
      <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <svg
          viewBox="0 0 100 100"
          className="size-32 shrink-0 -rotate-90"
          aria-hidden
        >
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            strokeWidth="14"
            className={REST_STROKE}
          />
          {segments.map((segment) => (
            <circle
              key={segment.label}
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              strokeWidth="14"
              className={segment.stroke}
              strokeDasharray={`${arc(segment.count)} ${CIRCUMFERENCE}`}
              strokeDashoffset={-(segment.start / total) * CIRCUMFERENCE}
            >
              <title>{`${segment.label}: ${segment.count}/${total}`}</title>
            </circle>
          ))}
          <text
            x="50"
            y="50"
            className="rotate-90 fill-foreground text-[18px] font-semibold"
            style={{ transformOrigin: "50px 50px" }}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {total}
          </text>
        </svg>
        <ul className="m-0 w-full min-w-0 list-none space-y-2 p-0">
          {segments.map((segment) => (
            <li key={segment.label} className="text-xs">
              <div className="flex items-center gap-2">
                <span className={`size-2.5 shrink-0 rounded-sm ${segment.dot}`} />
                <span className="min-w-0 truncate font-medium">
                  {segment.label}
                </span>
                <span className="ml-auto shrink-0 tabular-nums text-muted-foreground">
                  {segment.count}/{total}
                  {segment.detail && ` · ${segment.detail}`}
                </span>
              </div>
              {segment.note && (
                <p className="mt-0.5 pl-[18px] text-[11px] text-muted-foreground">
                  {segment.note}
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}
