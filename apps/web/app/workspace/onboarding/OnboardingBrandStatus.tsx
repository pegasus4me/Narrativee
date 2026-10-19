import { Check, Globe, LoaderCircle } from "lucide-react";
import BrandScanProgress from "@/app/components/workspace/BrandScanProgress";
import { useLanguage } from "@/app/components/providers/language-context";
import type { Brand } from "@/lib/api/brands";
import type { SiteAnalysis } from "@/lib/api/analysis";

export const activeStatuses = new Set([
  "queued",
  "scraping",
  "synthesizing",
  "discovering_competitors",
  "scanning_competitors",
  "comparing_competitors",
]);

export type OnboardingBrand = {
  brand: Brand;
  analysis: SiteAnalysis | null;
  scanError?: boolean;
};

export default function OnboardingBrandStatus({
  brand,
  analysis,
  scanError,
}: OnboardingBrand) {
  const { t } = useLanguage();
  const scanning = Boolean(
    brand.analysisId &&
      !scanError &&
      (!analysis || activeStatuses.has(analysis.status)),
  );
  const failed =
    analysis?.status === "failed" ||
    analysis?.status === "competitor_analysis_failed";
  const complete =
    analysis?.status === "completed" ||
    analysis?.status === "awaiting_competitor_confirmation";
  return (
    <article className=" p-5" aria-live="polite">
      <div className="flex items-center gap-3">
        {complete ? (
          <Check aria-hidden="true" className="size-4 text-emerald-600" />
        ) : scanning ? (
          <LoaderCircle
            aria-hidden="true"
            className="size-4 animate-spin text-muted-foreground"
          />
        ) : (
          <Globe aria-hidden="true" className="size-4 text-muted-foreground" />
        )}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <h2 className="truncate text-sm font-medium">
            {brand.url ? (
              <a
                href={brand.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded hover:underline focus-visible:outline-2 focus-visible:outline-ring"
              >
                {brand.name}
              </a>
            ) : (
              brand.name
            )}
          </h2>
          {brand.url && (
            <a
              href="https://www.shopify.com"
              target="_blank"
              rel="noopener noreferrer"
              title="Shopify"
              className="shrink-0 rounded focus-visible:outline-2 focus-visible:outline-ring"
            >
              <img
                src="https://imgs.search.brave.com/nXYP12JM5frb-HAZZemqnlArWY1Xqtc-f3PL0_hwVac/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly93d3cu/cG5nYWxsLmNvbS93/cC1jb250ZW50L3Vw/bG9hZHMvMTMvU2hv/cGlmeS1Mb2dvLVBO/Ry5wbmc"
                width={40}
                height={40}
                alt="Shopify"
                className="size-10 object-contain"
              />
            </a>
          )}
        </div>
        <span className="text-xs text-muted-foreground">
          {t(
            scanning
              ? "Researching"
              : failed
                ? "Scan needs a retry"
                : scanError
                  ? "Scan status unavailable"
                  : complete
                    ? "Ready"
                    : brand.url
                      ? "Scan starting"
                      : "Ready to set up manually",
          )}
        </span>
      </div>
      {scanning && <BrandScanProgress analysis={analysis} />}
      {complete && analysis?.error && (
        <p className="mt-2 text-xs text-muted-foreground" role="status">
          {analysis.error}
        </p>
      )}
      {failed && (
        <p className="mt-2 text-xs text-muted-foreground">
          {t(
            "You can continue to Studio and finish setting up this brand there.",
          )}
        </p>
      )}
    </article>
  );
}
