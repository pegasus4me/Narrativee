"use client";

import { campaignPlatforms, type CampaignContext } from "@/lib/api/studio";
import { ChevronDown } from "lucide-react";
import { useLanguage } from "../providers/language-context";

export default function CampaignDeliveryFields({
  value,
  onChange,
  disabled = false,
}: {
  value: CampaignContext;
  onChange: (value: CampaignContext) => void;
  disabled?: boolean;
}) {
  const { t } = useLanguage();
  const selected = campaignPlatforms.find(
    (platform) => platform.id === value.platforms?.[0],
  )?.label;
  return (
    <div className="space-y-4">
      <fieldset disabled={disabled}>
        <legend className="mb-2 text-sm font-medium">
          {t("Where will you run this campaign?")}
        </legend>
        <details className="group relative">
          <summary
            aria-label={t("Platforms")}
            aria-disabled={disabled}
            onClick={(event) => {
              if (disabled) event.preventDefault();
            }}
            className="flex h-10 w-full cursor-pointer list-none items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden"
          >
            <span className="truncate">
              {selected || t("Select one platform.")}
            </span>
            <ChevronDown
              size={16}
              aria-hidden="true"
              className="shrink-0 group-open:rotate-180"
            />
          </summary>
          <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-y-auto rounded-lg border border-border bg-background p-1 shadow-lg">
            {campaignPlatforms.map((platform) => (
              <label
                key={platform.id}
                className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${platform.id === "tiktok" ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer hover:bg-muted"}`}
              >
                <input
                  type="radio"
                  name="campaign-platforms"
                  value={platform.id}
                  disabled={platform.id === "tiktok"}
                  checked={value.platforms?.[0] === platform.id}
                  onChange={() =>
                    onChange({ ...value, platforms: [platform.id] })
                  }
                />
                {platform.label}
                {platform.id === "tiktok" && (
                  <span className="ml-auto text-xs">{t("Coming soon")}</span>
                )}
              </label>
            ))}
          </div>
        </details>
      </fieldset>
      <fieldset disabled={disabled}>
        <legend className="mb-2 text-sm font-medium">
          {t("Creative format")}
        </legend>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="campaign-format"
              value="image"
              checked={value.format === "image"}
              onChange={() => onChange({ ...value, format: "image" })}
            />
            {t("Image")}
          </label>
          <label className="flex items-center gap-2 text-muted-foreground">
            <input type="radio" name="campaign-format" value="video" disabled />
            {t("Video (not available yet)")}
          </label>
        </div>
      </fieldset>
    </div>
  );
}
