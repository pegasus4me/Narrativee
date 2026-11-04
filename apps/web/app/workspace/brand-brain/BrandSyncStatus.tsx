"use client";

import { Loader2 } from "lucide-react";
import { useLanguage } from "@/app/components/providers/language-context";

/** Says the website is being read, so findings appearing later are not a surprise. */
export function BrandSyncStatus({
  syncing,
  website,
}: {
  syncing: boolean;
  website: string | null;
}): React.ReactNode {
  const { t } = useLanguage();
  if (!syncing) return null;
  const host = website?.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <p
      role="status"
      className="mb-5 flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground"
    >
      <Loader2 aria-hidden="true" size={15} className="shrink-0 animate-spin" />
      {host
        ? t(
            "Reading {site}… colors, fonts and tone appear here as we find them.",
          ).replace("{site}", host)
        : t(
            "Reading your website… colors, fonts and tone appear here as we find them.",
          )}
    </p>
  );
}
