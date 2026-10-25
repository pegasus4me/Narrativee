import { useState } from "react";
import { LoaderCircle, ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { extractBrandProducts } from "@/lib/api/brand-brain";
import { useLanguage } from "@/app/components/providers/language-context";
import type { BrandBrainController } from "./useBrandBrain";

export function ProductExtractor({
  brain,
  brandId,
  website,
  onBusyChange,
}: {
  brain: BrandBrainController;
  brandId: string;
  website: string | null;
  onBusyChange?: (busy: boolean) => void;
}) {
  const { t } = useLanguage();
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof extractBrandProducts>
  > | null>(null);
  const busy = extracting || brain.busy;

  async function extract() {
    if (busy) return;
    setExtracting(true);
    onBusyChange?.(true);
    setError(null);
    setResult(null);
    try {
      setResult(await extractBrandProducts(brandId));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Could not extract products. Please try again."),
      );
    } finally {
      try {
        await brain.refresh();
      } catch {
        setError(t("Could not refresh your products. Please retry."));
      }
      setExtracting(false);
      onBusyChange?.(false);
    }
  }

  if (!website) return null;

  return (
    <div className="space-y-2">
      <Button
        variant="outline"
        disabled={busy || brain.syncing || !brain.data}
        onClick={() => void extract()}
      >
        {extracting ? (
          <LoaderCircle size={16} aria-hidden="true" className="animate-spin" />
        ) : (
          <ScanSearch size={16} aria-hidden="true" />
        )}
        {t(extracting ? "Extracting products…" : "Extract products")}
      </Button>
      {extracting && (
        <p role="status" className="text-sm text-muted-foreground">
          {t(
            "Reading product pages and saving their photos. This may take a minute.",
          )}
        </p>
      )}
      {result && (
        <div role="status" className="space-y-2 text-sm text-muted-foreground">
          <p>
            {t(
              result.imported || result.photos
                ? "Products and photos are saved in Brand Brain."
                : result.refreshed
                  ? "Product descriptions were updated from their product pages."
                  : "No new products were found. You can add a product manually below.",
            )}
          </p>
          {result.warnings.map((warning, index) => (
            <p key={`${index}:${warning}`}>{warning}</p>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
