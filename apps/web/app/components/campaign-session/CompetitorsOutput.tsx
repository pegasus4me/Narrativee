"use client";

import type { CreativeRun } from "@/lib/api/harness";
import { useLanguage } from "../providers/language-context";
import BrandFavicon from "../workspace/BrandFavicon";
import {
  rankedAdSignal,
  topAdPerAdvertiser,
} from "../studio/research/ranked-ads";

// The ads competitors back hardest; the full ranking lives in the Studio.
const TOP_ADS_SHOWN = 3;
const AD_EXCERPT_CHARS = 110;

/** The competitor ads competitors back most, and the opening they leave. */
export default function CompetitorsOutput({
  run,
}: {
  run: CreativeRun;
}): React.ReactNode {
  const { t } = useLanguage();
  const adsById = new Map((run.competitorAds ?? []).map((ad) => [ad.id, ad]));
  const topAds = topAdPerAdvertiser(run.adRanking?.ads ?? []).slice(
    0,
    TOP_ADS_SHOWN,
  );
  const openings = run.competitiveAnalysis?.opportunities ?? [];
  return (
    <div className="space-y-3">
      {topAds.length > 0 && (
        <ul className="m-0 grid list-none gap-2 p-0 gap-y-4 sm:grid-cols-3 sm:gap-x-6">
          {topAds.map((ad) => (
            <li key={ad.adId} className="text-xs leading-5">
              <p className="m-0 flex items-center gap-2 text-sm font-semibold text-foreground">
                <BrandFavicon
                  url={adsById.get(ad.adId)?.landingUrl}
                  name={ad.advertiser}
                  size={16}
                  className="text-muted-foreground"
                />
                <span className="min-w-0 truncate">{ad.advertiser}</span>
              </p>
              <p className="m-0 text-muted-foreground">
                {rankedAdSignal(ad, t)}
              </p>
              <p className="m-0 mt-1 line-clamp-3 text-muted-foreground">
                “
                {adsById
                  .get(ad.adId)
                  ?.text.split("\n")[0]
                  ?.slice(0, AD_EXCERPT_CHARS)}
                ”
              </p>
            </li>
          ))}
        </ul>
      )}
      {openings.length > 0 && (
        <ul className="m-0 list-none space-y-2 p-0 text-sm leading-6">
          {openings.map(({ opportunity, rationale }) => (
            <li key={opportunity}>
              <span className="font-semibold">{t("Opening")}:</span>{" "}
              {opportunity}
              <span className="block text-xs text-muted-foreground">
                {rationale}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
