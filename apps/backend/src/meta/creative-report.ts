/** Money and conversion results; ROAS and cost per purchase are derived by the reader. */
export interface PerformanceMetrics {
  spend: number;
  purchases: number;
  purchaseValue: number;
}

/** A creative↔ad link inside the report's scope (one creative file or one campaign). */
export interface ReportLink {
  readonly assetId: string;
  readonly projectId: string;
  readonly adId: string;
  readonly imageHash: string | null;
}

/** One ad's whole results for one day. */
export interface ReportAdDay extends PerformanceMetrics {
  readonly adId: string;
  readonly date: string;
}

/** One image's share of a multi-image ad for one day. */
export interface ReportImageDay extends ReportAdDay {
  readonly imageHash: string;
}

/** Results of one creative across all the ads it runs in. */
export interface CreativeReport {
  readonly assetId: string;
  readonly projectId: string;
  readonly ads: number;
  /** True when at least one of its ads mixes several creatives and Meta gave no per-image split. */
  readonly shared: boolean;
  readonly metrics: PerformanceMetrics;
}

/** Totals, a gap-free daily series and per-creative results for one scope. */
export interface PerformanceReport {
  readonly totals: PerformanceMetrics;
  readonly daily: readonly ({ readonly date: string } & PerformanceMetrics)[];
  readonly creatives: readonly CreativeReport[];
}

const DAY_MS = 86_400_000;

const emptyMetrics = (): PerformanceMetrics => ({
  spend: 0,
  purchases: 0,
  purchaseValue: 0,
});

function addInto(target: PerformanceMetrics, source: PerformanceMetrics) {
  target.spend += source.spend;
  target.purchases += source.purchases;
  target.purchaseValue += source.purchaseValue;
}

function groupBy<T>(items: readonly T[], key: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const group = groups.get(key(item));
    if (group) group.push(item);
    else groups.set(key(item), [item]);
  }
  return groups;
}

function daysBetween(since: string, until: string): string[] {
  const dates: string[] = [];
  for (
    let time = Date.parse(`${since}T00:00:00Z`);
    time <= Date.parse(`${until}T00:00:00Z`);
    time += DAY_MS
  )
    dates.push(new Date(time).toISOString().slice(0, 10));
  return dates;
}

/**
 * Builds a scope's report without double counting: an ad's spend is counted once,
 * split per image only when Meta reported a per-image breakdown covering every linked creative.
 */
export function buildPerformanceReport(input: {
  readonly since: string;
  readonly until: string;
  readonly links: readonly ReportLink[];
  readonly adDays: readonly ReportAdDay[];
  readonly imageDays: readonly ReportImageDay[];
  /** How many creatives (brand-wide) each ad is linked to. */
  readonly creativesPerAd: ReadonlyMap<string, number>;
}): PerformanceReport {
  const daily = new Map(
    daysBetween(input.since, input.until).map((date) => [date, emptyMetrics()]),
  );
  const adDaysByAd = groupBy(input.adDays, (row) => row.adId);
  const imageDaysByAd = groupBy(input.imageDays, (row) => row.adId);
  const creatives = new Map<
    string,
    {
      link: ReportLink;
      ads: number;
      shared: boolean;
      metrics: PerformanceMetrics;
    }
  >();

  for (const [adId, adLinks] of groupBy(input.links, (link) => link.adId)) {
    const imageRows = imageDaysByAd.get(adId) ?? [];
    const isSplit =
      imageRows.length > 0 && adLinks.every((link) => link.imageHash !== null);
    const linkedHashes = new Set(adLinks.map((link) => link.imageHash));
    const countedRows = isSplit
      ? imageRows.filter((row) => linkedHashes.has(row.imageHash))
      : (adDaysByAd.get(adId) ?? []);
    for (const row of countedRows) {
      const day = daily.get(row.date);
      if (day) addInto(day, row);
    }

    const isShared = !isSplit && (input.creativesPerAd.get(adId) ?? 1) > 1;
    for (const link of adLinks) {
      const rows = isSplit
        ? countedRows.filter(
            (row) => "imageHash" in row && row.imageHash === link.imageHash,
          )
        : countedRows;
      const creative = creatives.get(link.assetId) ?? {
        link,
        ads: 0,
        shared: false,
        metrics: emptyMetrics(),
      };
      creative.ads += 1;
      creative.shared ||= isShared;
      for (const row of rows) addInto(creative.metrics, row);
      creatives.set(link.assetId, creative);
    }
  }

  const totals = emptyMetrics();
  for (const day of daily.values()) addInto(totals, day);
  return {
    totals,
    daily: [...daily].map(([date, metrics]) => ({ date, ...metrics })),
    creatives: [...creatives.values()].map(
      ({ link, ads, shared, metrics }) => ({
        assetId: link.assetId,
        projectId: link.projectId,
        ads,
        shared,
        metrics,
      }),
    ),
  };
}
