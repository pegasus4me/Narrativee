import { z } from "zod";
import { callTreg } from "../treg/treg-call";
import type { RisingQuery, TrendsReader } from "./market-trends.types";

/** SerpApi's Google Trends is the provider that returns related rising searches. */
const RISING_QUERIES_ENDPOINT = "serpapi.x.google-trends";
/** A call costs $0.015; the ceiling only stops a mispriced call. */
const MAX_COST_PER_CALL_USD = 0.03;
/** One month: long enough to see a rise, short enough to be news. */
const TRENDS_WINDOW = "today 1-m";
const MAX_QUERY_CHARS = 120;
const BREAKOUT = "Breakout";

const risingRow = z.object({
  query: z.string().trim().min(1).max(MAX_QUERY_CHARS),
  value: z.string(),
  extracted_value: z.number().nonnegative(),
  link: z.string().url(),
});

/** Reads the `related_queries.rising` list of a SerpApi Google Trends answer. */
export function normalizeRisingQueries(
  value: unknown,
  term: string,
  geo: string,
): RisingQuery[] {
  const parsed = z
    .object({
      related_queries: z
        .object({ rising: z.array(z.unknown()).nullish() })
        .nullish(),
    })
    .safeParse(value);
  const rows =
    (parsed.success ? parsed.data.related_queries?.rising : null) ?? [];
  return rows.flatMap((row) => {
    const item = risingRow.safeParse(row);
    if (!item.success) return [];
    return [
      {
        term,
        query: item.data.query.toLowerCase(),
        growth: Math.round(item.data.extracted_value),
        isBreakout: item.data.value === BREAKOUT,
        geo,
        url: item.data.link,
      },
    ];
  });
}

/** A trends reader that goes through treg, or null when the server has no TREG_TOKEN. */
export function tregTrendsReader(): TrendsReader | null {
  const token = process.env.TREG_TOKEN;
  if (!token) return null;
  return {
    risingQueries: async (term, geo) =>
      normalizeRisingQueries(
        await callTreg(
          token,
          RISING_QUERIES_ENDPOINT,
          {
            query: {
              engine: "google_trends",
              q: term,
              data_type: "RELATED_QUERIES",
              geo,
              date: TRENDS_WINDOW,
            },
          },
          MAX_COST_PER_CALL_USD,
        ),
        term,
        geo,
      ),
  };
}
