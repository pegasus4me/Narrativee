"use client";

import { useEffect, useState } from "react";
import { getBrand, setCompetitorSpying } from "@/lib/api/brands";
import { useLanguage } from "../providers/language-context";
import { useBrands } from "./BrandProvider";

/** Header pill that turns autopilot monitoring (brand listening, competitor ads and socials) on or off for the active brand. */
export default function MonitoringToggle(): React.ReactNode {
  const { t } = useLanguage();
  const { active } = useBrands();
  const [isMonitoring, setIsMonitoring] = useState(
    active?.competitorSpying ?? false,
  );
  const [isSaving, setIsSaving] = useState(false);
  const brandId = active && !active.provisional ? active.id : null;

  // Read fresh from the server: the brand list loaded earlier may predate a toggle.
  useEffect(() => {
    if (!brandId) return;
    let isCurrent = true;
    setIsMonitoring(active?.competitorSpying ?? false);
    getBrand(brandId)
      .then((brand) => {
        if (isCurrent) setIsMonitoring(brand.competitorSpying ?? false);
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [brandId, active?.competitorSpying]);

  if (!brandId) return null;

  const toggle = async (): Promise<void> => {
    const next = !isMonitoring;
    setIsMonitoring(next);
    setIsSaving(true);
    try {
      setIsMonitoring(
        (await setCompetitorSpying(brandId, next)).competitorSpying,
      );
    } catch {
      setIsMonitoring(!next);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isMonitoring}
      aria-busy={isSaving}
      disabled={isSaving}
      onClick={() => void toggle()}
      title={t(
        "Let your strategist keep reading what people say about you and what competitors do",
      )}
      className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait"
    >
      <span>{` Monitoring ${isMonitoring ? " ON" : " OFF"}`}</span>
      <span
        aria-hidden
        className={`flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
          isMonitoring ? "bg-[#FF00C8]" : "bg-muted-foreground/30"
        }`}
      >
        <span
          className={`size-3 rounded-full bg-white transition-transform ${
            isMonitoring ? "translate-x-3" : ""
          }`}
        />
      </span>
    </button>
  );
}
