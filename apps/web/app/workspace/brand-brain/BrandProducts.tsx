"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { BrandProduct } from "@/lib/api/brand-brain";
import type { BrandBrainController } from "./useBrandBrain";
import { useLanguage } from "@/app/components/providers/language-context";
import { ProductCard } from "./ProductCard";
import { ProductsEmptyState } from "./ProductsEmptyState";
import { ProductForm } from "./ProductForm";
import { ProductExtractor } from "./ProductExtractor";

export function BrandProducts({
  brain,
  brandId,
  onBusyChange,
  startAdd = false,
  showIntro = true,
  website = null,
}: {
  brain: BrandBrainController;
  brandId: string;
  onBusyChange?: (busy: boolean) => void;
  startAdd?: boolean;
  showIntro?: boolean;
  website?: string | null;
}) {
  const { t } = useLanguage();
  const [editing, setEditing] = useState<BrandProduct | "new" | null>(
    startAdd ? "new" : null,
  );
  const [removing, setRemoving] = useState<string | null>(null);
  const products = brain.data?.products ?? [];

  async function remove(id: string) {
    onBusyChange?.(true);
    try {
      if (await brain.archiveProduct(id)) setRemoving(null);
    } finally {
      onBusyChange?.(false);
    }
  }

  if (editing)
    return (
      <ProductForm
        key={typeof editing === "object" ? editing?.id : "new"}
        brandId={brandId}
        product={editing && editing !== "new" ? editing : undefined}
        onBusyChange={onBusyChange}
        onSaved={async () => {
          await brain.refresh();
          setEditing(null);
        }}
        onCancel={() => {
          brain.retry();
          setEditing(null);
        }}
      />
    );

  return (
    <section aria-label="Product library" className="space-y-5">
      {showIntro && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="m-0 text-lg font-medium">
              {t("Your products")}
              {products.length > 0 && (
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  {products.length}
                </span>
              )}
            </h2>
            <p className="m-0 mt-2 text-sm text-muted-foreground">
              {t(
                "Your products, photos, and the details your agents should use.",
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ProductExtractor
              brain={brain}
              brandId={brandId}
              website={website}
              onBusyChange={onBusyChange}
            />
            <button
              type="button"
              disabled={brain.busy}
              onClick={() => setEditing("new")}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-40"
            >
              <Plus size={15} />
              {t(products.length ? "Add product" : "Add your first product")}
            </button>
          </div>
        </div>
      )}
      {showIntro && !products.length && (
        <ProductsEmptyState canExtract={Boolean(website)} />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            brandId={brandId}
            product={product}
            photos={
              brain.data?.assets.filter(
                (asset) => asset.productId === product.id,
              ) ?? []
            }
            busy={brain.busy}
            removing={removing === product.id}
            onEdit={() => setEditing(product)}
            onAskRemove={() => setRemoving(product.id)}
            onConfirmRemove={() => void remove(product.id)}
            onCancelRemove={() => setRemoving(null)}
            onRemovePhoto={(photoId) => void brain.archiveImage(photoId)}
          />
        ))}
      </div>
    </section>
  );
}
