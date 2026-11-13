import { API_URL } from "../api-config";

/** One distinct competitor ad, ranked by days live. Every number comes from the server. */
export interface RankedAd {
  readonly id: string;
  readonly sourceUrl: string;
  readonly text: string;
  readonly startedAt: string;
  readonly daysLive: number;
  readonly versions: number;
  readonly angle: string | null;
}

/** What the check found for one competitor's page. */
export type CompetitorReport =
  | {
      readonly status: "no_ads";
      readonly name: string;
      readonly pageUrl: string;
    }
  | {
      readonly status: "found";
      readonly name: string;
      readonly pageUrl: string;
      readonly adsRead: number;
      readonly isPartial: boolean;
      readonly ads: readonly RankedAd[];
    };

export type AdCheckStep =
  | "reading_site"
  | "finding_competitors"
  | "reading_ads"
  | "done"
  | "failed";

/** A check as the server shows it: names and totals to everyone, ranked ads only when signed in. */
export interface AdCheckView {
  readonly id: string;
  readonly step: AdCheckStep;
  readonly error: string | null;
  readonly competitors: readonly { readonly name: string }[];
  readonly totals: {
    readonly competitors: number;
    readonly ads: number;
  } | null;
  readonly reports: readonly CompetitorReport[] | null;
}

export interface AdCheckInput {
  readonly url: string;
  readonly country: string;
}

export interface ImportResult {
  readonly competitors: number;
  readonly ads: number;
}

/** A refused or failed request; `status` 404 means the check expired. */
export class AdCheckError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  init?: RequestInit,
  isValid?: (value: unknown) => value is T,
): Promise<T> {
  const response = await fetch(`${API_URL}/public/ad-check${path}`, {
    ...init,
    credentials: "include",
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body: unknown = await response.json().catch(() => null);
  if (response.ok && body !== null && (!isValid || isValid(body)))
    return body as T;
  const message =
    typeof body === "object" && body !== null && "error" in body
      ? body.error
      : null;
  throw new AdCheckError(
    typeof message === "string"
      ? message
      : "The check could not be completed. Please retry shortly.",
    response.status,
  );
}

const isView = (value: unknown): value is AdCheckView =>
  typeof value === "object" && value !== null && "step" in value;

/** Starts a check of the visitor's site and returns its id. */
export async function startAdCheck(input: AdCheckInput): Promise<string> {
  const { id } = await request<{ id: string }>("", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return id;
}

/** Reads a check's progress, with the ranked ads once the visitor is signed in. */
export const getAdCheck = (id: string): Promise<AdCheckView> =>
  request(`/${encodeURIComponent(id)}`, undefined, isView);

/** Saves the check's competitors and ads in one of the signed-in user's brands. */
export const importAdCheck = (
  id: string,
  brandId: string,
): Promise<ImportResult> =>
  request(`/${encodeURIComponent(id)}/import`, {
    method: "POST",
    body: JSON.stringify({ brandId }),
  });
