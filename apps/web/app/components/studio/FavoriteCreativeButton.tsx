"use client";
import { useState } from "react";
import { Star } from "lucide-react";
import { setStudioCreativeFavorite } from "@/lib/api/studio";
import { useLanguage } from "../providers/language-context";

/** Keeps a creative in the user's favorites; the star updates at once and reverts if saving fails. */
export default function FavoriteCreativeButton({
  assetId,
  initialFavorite,
  onChange,
}: {
  assetId: string;
  initialFavorite: boolean;
  onChange?: (isFavorite: boolean) => void;
}) {
  const { t } = useLanguage();
  const [isFavorite, setIsFavorite] = useState(initialFavorite);
  const [isSaving, setIsSaving] = useState(false);
  const label = isFavorite ? t("Remove from favorites") : t("Add to favorites");

  const toggle = async () => {
    const next = !isFavorite;
    setIsFavorite(next);
    setIsSaving(true);
    try {
      await setStudioCreativeFavorite(assetId, next);
      onChange?.(next);
    } catch {
      setIsFavorite(!next);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <button
      type="button"
      aria-pressed={isFavorite}
      aria-label={label}
      title={label}
      disabled={isSaving}
      onClick={() => void toggle()}
      className={`shrink-0 rounded p-1 hover:bg-muted disabled:opacity-60 ${
        isFavorite ? "text-amber-500" : "text-muted-foreground"
      }`}
    >
      <Star size={16} fill={isFavorite ? "currentColor" : "none"} />
    </button>
  );
}
