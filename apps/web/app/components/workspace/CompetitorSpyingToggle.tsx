"use client";

import { useEffect, useState } from "react";
import { Flower } from "lucide-react";
import { getBrand, setCompetitorSpying } from "@/lib/api/brands";
import { useLanguage } from "../providers/language-context";
import { useBrands } from "./BrandProvider";

/** Header pill that turns autopilot competitor spying on or off for the active brand. */
export default function CompetitorSpyingToggle(): React.ReactNode {
  const { t } = useLanguage();
  const { active } = useBrands();
  const [isSpying, setIsSpying] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const brandId = active && !active.provisional ? active.id : null;

  // Read fresh from the server: the brand list loaded earlier may predate a toggle.
  useEffect(() => {
    if (!brandId) return;
    let isCurrent = true;
    setIsSpying(false);
    getBrand(brandId)
      .then((brand) => {
        if (isCurrent) setIsSpying(brand.competitorSpying ?? false);
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [brandId]);

  if (!brandId) return null;

  const toggle = async (): Promise<void> => {
    const next = !isSpying;
    setIsSpying(next);
    setIsSaving(true);
    try {
      setIsSpying((await setCompetitorSpying(brandId, next)).competitorSpying);
    } catch {
      setIsSpying(!next);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isSpying}
      aria-busy={isSaving}
      disabled={isSaving}
      onClick={() => void toggle()}
      title={t("Let your agent watch what competitors are doing")}
      className={`flex h-9 cursor-pointer items-center gap-3 rounded-full border bg-linear-to-r bg-[length:200%_100%] pl-4 pr-1.5 text-sm transition-colors animate-[gradient-shift_3s_ease_infinite] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait motion-reduce:animate-none ${
        isSpying
          ? "border-secondary/60 from-secondary/10 via-secondary/35 to-secondary/10 text-foreground"
          : "border-border from-muted via-secondary/15 to-muted text-muted-foreground hover:text-foreground"
      }`}
    >
      <span>{t("spying competitors")}</span>
      <Flower
        aria-hidden
        className={`size-6 animate-[spin_6s_linear_infinite] transition-all motion-reduce:animate-none ${
          isSpying
            ? "fill-secondary text-secondary-foreground"
            : "fill-secondary/40 text-muted-foreground"
        }`}
      />
    </button>
  );
}
