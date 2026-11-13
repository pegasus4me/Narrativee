import type { FirecrawlClient } from "../analysis/firecrawl.client";
import type { OpenAIBrandSynthesizer } from "../analysis/openai-brand-synthesizer";
import type { MetaPageCandidate } from "../competitors/meta-page-search";
import type { FoundCompetitor } from "./ad-check.types";

/** How many competitors the check reads ads for. */
export const MAX_COMPETITORS = 4;

export type FindCompetitors = (
  url: string,
  onStep: (step: "reading_site" | "finding_competitors") => void,
) => Promise<FoundCompetitor[]>;

export interface CompetitorFinderDependencies {
  readonly firecrawl: Pick<
    FirecrawlClient,
    "scrapeInitialHomepage" | "searchInitialWeb"
  >;
  readonly synthesizer: Pick<
    OpenAIBrandSynthesizer,
    "synthesize" | "discoverCompetitors"
  >;
  /** Null when Facebook page search is not configured; no competitor can then be read. */
  readonly searchPages: ((brand: string) => Promise<MetaPageCandidate[]>) | null;
}

/**
 * Reads the brand's homepage, then lets the existing discovery agent name its competitors
 * and their Facebook pages. Only competitors with a page are kept, direct ones first,
 * because the check can only read ads from a page.
 */
export function createCompetitorFinder(
  deps: CompetitorFinderDependencies,
): FindCompetitors {
  return async (url, onStep) => {
    onStep("reading_site");
    const document = await deps.firecrawl.scrapeInitialHomepage(url);
    const diagnosis = await deps.synthesizer.synthesize(url, document);
    onStep("finding_competitors");
    const discovered = await deps.synthesizer.discoverCompetitors(
      url,
      diagnosis,
      {
        searchWeb: (query) => deps.firecrawl.searchInitialWeb(query, 6),
        searchMetaPages: deps.searchPages,
      },
    );
    return discovered
      .flatMap(({ name, domain, metaPageId, type }) =>
        metaPageId ? [{ name, domain, metaPageId, type }] : [],
      )
      .sort((a, b) => Number(b.type === "direct") - Number(a.type === "direct"))
      .slice(0, MAX_COMPETITORS);
  };
}
