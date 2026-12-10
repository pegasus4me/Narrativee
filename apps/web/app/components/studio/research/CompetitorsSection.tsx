"use client";

import type { ResearchedBrand } from "@/lib/research-run";
import { useLanguage } from "../../providers/language-context";

/** The brands the research compared against, and the ones it checked without finding ads. */
export default function CompetitorsSection({
  brands,
  isActive,
}: {
  brands: readonly ResearchedBrand[];
  isActive: boolean;
}): React.ReactNode {
  const { t } = useLanguage();
  const featured = brands.filter((brand) => brand.analysis || brand.adCount);
  const withoutAds = brands.filter(
    (brand) => !brand.analysis && !brand.adCount,
  );
  if (!brands.length) return null;
  return (
    <section aria-labelledby="research-competitors" className="space-y-4">
      <h2 id="research-competitors" className="text-base font-semibold">
        {t("Competitors")}
      </h2>
      {!!featured.length && (
        <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
          {featured.map((brand) => (
            <li
              key={brand.name}
              className="space-y-2 rounded-xl border border-border bg-background p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                  {brand.name.slice(0, 1).toUpperCase()}
                </span>
                <h3 className="text-sm font-semibold">{brand.name}</h3>
                {brand.analysis && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                    {t(brand.analysis.relationship)}
                  </span>
                )}
                <span className="ml-auto text-xs text-muted-foreground">
                  {brand.adCount} {t(brand.adCount === 1 ? "ad" : "ads")}
                </span>
              </div>
              {brand.analysis && (
                <p className="text-sm leading-6 text-muted-foreground">
                  {brand.analysis.positioning}
                </p>
              )}
              {brand.analysis?.sourceUrls[0] && (
                <a
                  href={brand.analysis.sourceUrls[0]}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-xs underline underline-offset-2"
                >
                  {t("Evidence source")}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
      {!!withoutAds.length && (
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {t(
              isActive
                ? "Checked so far"
                : "Also checked, no current Meta ads found",
            )}
            :
          </span>{" "}
          {withoutAds.map((brand) => brand.name).join(", ")}
        </p>
      )}
    </section>
  );
}
