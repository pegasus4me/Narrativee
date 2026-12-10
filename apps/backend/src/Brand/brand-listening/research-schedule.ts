/** UTC hours the brand-listening task reads the brand's comments, reviews and Reddit. */
export const LISTENING_HOURS_UTC = [8, 20] as const;
/** UTC hours the competitor-spying task reads competitors' new Meta ads. */
export const COMPETITOR_ADS_HOURS_UTC = [6, 18] as const;
/** UTC hours the social-spying task reads viral TikTok posts. */
export const SOCIAL_SPYING_HOURS_UTC = [7] as const;
/** UTC hours the market-trends task reads rising searches; Google Trends moves daily at most. */
export const MARKET_TRENDS_HOURS_UTC = [9] as const;
/** UTC hours the strategist reviews each brand; after every side of monitoring has run. */
export const STRATEGIST_HOURS_UTC = [10] as const;

/** A Trigger.dev cron that runs on the hour at each of these UTC hours. */
export function hourlyCron(hours: readonly number[]): string {
  return `0 ${hours.join(",")} * * *`;
}

/** The next time, after `now`, that a task running at these UTC hours starts. */
export function nextRunAt(
  hours: readonly number[],
  now: Date = new Date(),
): Date {
  const candidates = [0, 1].flatMap((dayOffset) =>
    hours.map((hour) => {
      const run = new Date(now);
      run.setUTCDate(run.getUTCDate() + dayOffset);
      run.setUTCHours(hour, 0, 0, 0);
      return run;
    }),
  );
  return candidates
    .filter((run) => run > now)
    .sort((a, b) => a.getTime() - b.getTime())[0]!;
}

/** When each side of monitoring next checks for news. */
export interface NextChecks {
  readonly customers: string;
  readonly competitors: string;
  readonly trends: string;
}

export function nextChecks(now: Date = new Date()): NextChecks {
  return {
    customers: nextRunAt(LISTENING_HOURS_UTC, now).toISOString(),
    competitors: nextRunAt(
      [...COMPETITOR_ADS_HOURS_UTC, ...SOCIAL_SPYING_HOURS_UTC],
      now,
    ).toISOString(),
    trends: nextRunAt(MARKET_TRENDS_HOURS_UTC, now).toISOString(),
  };
}
