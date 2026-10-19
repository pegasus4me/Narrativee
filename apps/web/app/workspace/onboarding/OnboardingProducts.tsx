import { useEffect, useState } from "react";
import { useLanguage } from "@/app/components/providers/language-context";
import { BrandProducts } from "../brand-brain/BrandProducts";
import { ProductExtractor } from "../brand-brain/ProductExtractor";
import { useBrandBrain } from "../brand-brain/useBrandBrain";

export default function OnboardingProducts({
  brandId,
  website,
  onBusyChange,
}: {
  brandId: string;
  website: string | null;
  onBusyChange: (busy: boolean) => void;
}) {
  const { t } = useLanguage();
  const brain = useBrandBrain(brandId);
  const [extracting, setExtracting] = useState(false);
  const [editing, setEditing] = useState(false);
  const busy = extracting || editing || brain.busy;

  useEffect(() => {
    onBusyChange(busy);
    return () => onBusyChange(false);
  }, [busy, onBusyChange]);

  return (
    <section aria-label={t("Your products")} className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium">{t("Your products")}</h2>
          {website && (
            <ProductExtractor
              brain={brain}
              brandId={brandId}
              website={website}
              onBusyChange={setExtracting}
            />
          )}
        </div>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {t(
            website
              ? "Extract up to four products from your website, including their titles, descriptions and photos. Review or edit them before continuing."
              : "Add your product titles, descriptions and photos so your designer can use them.",
          )}
        </p>
      </div>
      {brain.error && (
        <div role="alert" className="text-sm text-destructive">
          <p>{brain.error}</p>
          <button
            type="button"
            onClick={brain.retry}
            className="mt-2 underline"
          >
            {t("Retry")}
          </button>
        </div>
      )}
      {brain.data ? (
        <div
          aria-busy={busy}
          className={extracting ? "pointer-events-none opacity-50" : ""}
          inert={extracting}
        >
          <BrandProducts
            brain={brain}
            brandId={brandId}
            showIntro={false}
            onBusyChange={setEditing}
          />
        </div>
      ) : (
        !brain.error && (
          <p role="status" className="text-sm text-muted-foreground">
            {t("Loading products…")}
          </p>
        )
      )}
    </section>
  );
}
