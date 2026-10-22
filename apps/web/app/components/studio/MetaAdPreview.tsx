"use client";
import type { ReactNode } from "react";
import type { CampaignAdCopy } from "@/lib/api/studio";
import { META_CALL_TO_ACTION_LABELS } from "@/lib/meta-call-to-action";
import { useLanguage } from "../providers/language-context";
import CopyTextButton from "./CopyTextButton";

/** A Facebook feed ad: page header and primary text above the image, headline and button below. */
export default function MetaAdPreview({
  adCopy,
  brandName,
  image,
}: {
  adCopy: CampaignAdCopy;
  brandName: string;
  image: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <>
      <div className="space-y-2 px-3 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
            {brandName.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">{brandName}</p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              {t("Sponsored")}
              <img
                src="/platform-logos/facebook.svg"
                alt="Facebook"
                className="size-3"
              />
            </p>
          </div>
        </div>
        <div className="flex items-start gap-1">
          <p className="line-clamp-3 flex-1 text-sm whitespace-pre-line">
            {adCopy.primaryText}
          </p>
          <CopyTextButton text={adCopy.primaryText} label="Primary text" />
        </div>
      </div>
      {image}
      <div className="flex items-center gap-3 bg-muted px-3 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <p className="truncate text-sm font-semibold">{adCopy.headline}</p>
          <CopyTextButton text={adCopy.headline} label="Headline" />
        </div>
        <span className="shrink-0 rounded-md bg-background px-3 py-1.5 text-xs font-semibold">
          {t(META_CALL_TO_ACTION_LABELS[adCopy.callToAction])}
        </span>
      </div>
    </>
  );
}
