import { randomUUID } from "node:crypto";
import { normalizeDomain } from "../competitors/competitor.schema";
import type { FindCompetitors } from "./ad-check.discovery";
import type { ReadCompetitorAds } from "./ad-check.service";
import type {
  AdCheckStep,
  AdCheckView,
  CompetitorReport,
  FoundCompetitor,
} from "./ad-check.types";

const JOB_TTL_MS = 12 * 60 * 60 * 1000;
const JOB_TIMEOUT_MS = 4 * 60 * 1000;
const MAX_JOBS = 100;
const FAILURE_MESSAGE =
  "We couldn't analyze that site. Check the address and try again.";

/** One check of a brand site: its competitors and, once read, one report per competitor in the same order. */
export interface AdCheckJob {
  readonly id: string;
  readonly url: string;
  readonly country: string;
  step: AdCheckStep;
  error: string | null;
  competitors: readonly FoundCompetitor[];
  reports: readonly CompetitorReport[] | null;
  readonly createdAt: number;
  /** Accounts whose lead has already been saved for this check. */
  readonly leadsSaved: Set<string>;
}

export interface AdCheckJobsDependencies {
  readonly find: FindCompetitors;
  readonly read: ReadCompetitorAds;
  readonly now?: () => number;
}

export interface AdCheckJobs {
  /** Starts a check, or returns the live one for the same site and country. */
  readonly start: (
    url: string,
    country: string,
  ) => { job: AdCheckJob; isNew: boolean };
  readonly get: (id: string) => AdCheckJob | null;
}

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("The ad check timed out")), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Keeps checks in server memory and runs each in the background.
 * shortcut: jobs are lost on restart and not shared between instances; move them to the database when the API runs on more than one.
 */
export function createAdCheckJobs(deps: AdCheckJobsDependencies): AdCheckJobs {
  const now = deps.now ?? Date.now;
  const jobs = new Map<string, AdCheckJob>();
  const byKey = new Map<string, string>();

  async function run(job: AdCheckJob): Promise<void> {
    try {
      await withTimeout(
        (async () => {
          const competitors = await deps.find(job.url, (step) => {
            job.step = step;
          });
          if (competitors.length === 0)
            throw new Error("No competitor with a Facebook page was found");
          job.competitors = competitors;
          job.step = "reading_ads";
          job.reports = await Promise.all(
            competitors.map((competitor) =>
              deps.read(competitor, job.country),
            ),
          );
          job.step = "done";
        })(),
        JOB_TIMEOUT_MS,
      );
    } catch (cause) {
      console.error("Ad check failed", job.url, cause);
      job.step = "failed";
      job.error = FAILURE_MESSAGE;
    }
  }

  function evictOldest(): void {
    const oldest = jobs.keys().next().value;
    if (oldest === undefined) return;
    jobs.delete(oldest);
    for (const [key, id] of byKey) if (id === oldest) byKey.delete(key);
  }

  return {
    start: (url, country) => {
      const key = `${normalizeDomain(url) ?? url}:${country}`;
      const existing = jobs.get(byKey.get(key) ?? "");
      if (
        existing &&
        existing.step !== "failed" &&
        now() - existing.createdAt < JOB_TTL_MS
      )
        return { job: existing, isNew: false };
      if (jobs.size >= MAX_JOBS) evictOldest();
      const job: AdCheckJob = {
        id: randomUUID(),
        url,
        country,
        step: "reading_site",
        error: null,
        competitors: [],
        reports: null,
        createdAt: now(),
        leadsSaved: new Set(),
      };
      jobs.set(job.id, job);
      byKey.set(key, job.id);
      void run(job);
      return { job, isNew: true };
    },
    get: (id) => jobs.get(id) ?? null,
  };
}

/** The job as a visitor may see it; ranked ads are included only for a signed-in account. */
export function viewJob(job: AdCheckJob, isUnlocked: boolean): AdCheckView {
  const reports = job.reports;
  return {
    id: job.id,
    step: job.step,
    error: job.error,
    competitors: job.competitors.map(({ name }) => ({ name })),
    totals: reports
      ? {
          competitors: reports.length,
          ads: reports.reduce(
            (sum, report) => sum + (report.status === "found" ? report.adsRead : 0),
            0,
          ),
        }
      : null,
    reports: isUnlocked ? reports : null,
  };
}
