"use client";

import { useState } from "react";
import { Pencil, X } from "lucide-react";
import type { BrainAsset, BrandProduct } from "@/lib/api/brand-brain";
import { useLanguage } from "@/app/components/providers/language-context";
import { cn } from "@/lib/utils";
import { AssetPreview } from "./AssetPreview";

const LONG_DESCRIPTION_LENGTH = 180;

/** One product: name, a short description that expands, its photos, and the edit and remove actions. */
export function ProductCard({
  brandId,
  product,
  photos,
  busy,
  removing,
  onEdit,
  onAskRemove,
  onConfirmRemove,
  onCancelRemove,
  onRemovePhoto,
}: {
  brandId: string;
  product: BrandProduct;
  photos: readonly BrainAsset[];
  busy: boolean;
  removing: boolean;
  onEdit: () => void;
  onAskRemove: () => void;
  onConfirmRemove: () => void;
  onCancelRemove: () => void;
  onRemovePhoto: (photoId: string) => void;
}): React.ReactNode {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const isLong =
    product.description.length > LONG_DESCRIPTION_LENGTH ||
    product.description.split("\n").length > 3;

  return (
    <article className="flex flex-col gap-4 rounded-xl bg-muted/60 p-4 dark:bg-white/[0.04]">
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="m-0 text-base font-semibold">{product.name}</h3>
          <p
            className={cn(
              "m-0 mt-1.5 whitespace-pre-wrap text-sm leading-6 text-muted-foreground",
              !expanded && "line-clamp-3",
            )}
          >
            {product.description}
          </p>
          {isLong && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
              className="mt-1 text-xs font-medium text-foreground underline underline-offset-4"
            >
              {t(expanded ? "Show less" : "Show more")}
            </button>
          )}
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
            photos.length
              ? "bg-background text-muted-foreground"
              : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
          )}
        >
          {photos.length === 0
            ? t("Needs a photo")
            : photos.length === 1
              ? t("1 photo")
              : t("{count} photos").replace("{count}", String(photos.length))}
        </span>
      </header>
      {photos.length > 0 && (
        <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-4">
          {photos.map((photo) => (
            <li
              key={photo.id}
              className="relative overflow-hidden rounded-lg bg-background"
            >
              <AssetPreview
                brandId={brandId}
                assetId={photo.id}
                alt={photo.caption || product.name}
                className="h-24 w-full object-contain p-2"
              />
              <button
                type="button"
                aria-label={t("Remove {file} from {product}")
                  .replace("{file}", photo.filename)
                  .replace("{product}", product.name)}
                disabled={busy}
                onClick={() => onRemovePhoto(photo.id)}
                className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-background/90 text-muted-foreground shadow-sm hover:text-foreground disabled:opacity-40"
              >
                <X size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <footer className="flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          disabled={busy}
          onClick={onEdit}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-background px-3 font-medium hover:bg-background/70 disabled:opacity-40"
        >
          <Pencil aria-hidden="true" size={14} />
          {t(photos.length ? "Edit or add photos" : "Add photos")}
        </button>
        {removing ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={onConfirmRemove}
              className="font-medium text-destructive"
            >
              {t("Confirm removal")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onCancelRemove}
              className="text-muted-foreground"
            >
              {t("Cancel")}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={onAskRemove}
            className="text-muted-foreground hover:text-foreground"
          >
            {t("Remove product")}
          </button>
        )}
      </footer>
    </article>
  );
}
