"use client";

import { Package } from "lucide-react";
import { useLanguage } from "@/app/components/providers/language-context";

/** Shown when a brand has no products yet: says why they matter, the buttons above do the rest. */
export function ProductsEmptyState({
  canExtract,
}: {
  canExtract: boolean;
}): React.ReactNode {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center rounded-xl bg-muted/60 px-6 py-12 text-center dark:bg-white/[0.04]">
      <span
        aria-hidden="true"
        className="mb-4 grid size-12 place-items-center rounded-xl bg-background text-muted-foreground"
      >
        <Package size={22} />
      </span>
      <h3 className="m-0 text-base font-semibold">{t("No products yet")}</h3>
      <p className="m-0 mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        {t(
          canExtract
            ? "Pull your products and photos from your website, or add one by hand. Your agents use them to make ads of your real products."
            : "Add a name, description, and photos so your agents can create with your actual product.",
        )}
      </p>
    </div>
  );
}
