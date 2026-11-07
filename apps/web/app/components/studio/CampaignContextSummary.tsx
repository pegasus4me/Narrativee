"use client";

import type { LucideIcon } from "lucide-react";
import { CalendarDays, Globe2, Image, Megaphone, Tag } from "lucide-react";
import { campaignPlatforms, type CampaignContext } from "@/lib/api/studio";
import { useLanguage } from "../providers/language-context";
import { countryFlag } from "./country-flag";

const DAY_MS = 86_400_000;

interface SummaryItem {
  readonly icon: LucideIcon;
  readonly label: string;
  readonly value: string;
  readonly detail?: string;
}

function formatPeriod(start: string, end: string, language: string) {
  const format = new Intl.DateTimeFormat(language, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
  const days =
    Math.round((toDate(end).getTime() - toDate(start).getTime()) / DAY_MS) + 1;
  return {
    value: `${format.format(toDate(start))} → ${format.format(toDate(end))}`,
    days,
  };
}

/** The campaign brief (platforms, format, market, dates, offer) as icon tiles. */
export default function CampaignContextSummary({
  context,
}: {
  context: CampaignContext;
}) {
  const { language, t } = useLanguage();
  const items: SummaryItem[] = [];
  if (context.platforms?.length)
    items.push({
      icon: Megaphone,
      label: t("Platforms"),
      value: campaignPlatforms
        .filter((platform) => context.platforms?.includes(platform.id))
        .map((platform) => platform.label)
        .join(", "),
    });
  if (context.format === "image")
    items.push({ icon: Image, label: t("Creative format"), value: t("Image") });
  if (context.markets?.length) {
    const names = new Intl.DisplayNames([language], { type: "region" });
    items.push({
      icon: Globe2,
      label: t("Target market"),
      value: context.markets
        .map((code) => `${countryFlag(code)} ${names.of(code) ?? code}`)
        .join(", "),
    });
  }
  if (context.startDate && context.endDate) {
    const period = formatPeriod(context.startDate, context.endDate, language);
    items.push({
      icon: CalendarDays,
      label: t("Campaign period"),
      value: period.value,
      detail: `${period.days} ${t("days")}`,
    });
  }
  if (context.offer)
    items.push({
      icon: Tag,
      label: t("Offer"),
      value: t(
        context.offer === "regular_price" ? "Regular price" : "Promotion",
      ),
      detail:
        context.discountPercent !== undefined
          ? `−${context.discountPercent}%`
          : undefined,
    });
  if (!items.length) return null;

  return (
    // Icons carry the field names visually; the labels stay for screen readers and hover.
    <dl className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
      {items.map(({ icon: Icon, label, value, detail }) => (
        <div
          key={label}
          title={label}
          className="flex items-center gap-1.5 whitespace-nowrap"
        >
          <Icon
            size={15}
            aria-hidden="true"
            className="shrink-0 text-muted-foreground"
          />
          <dt className="sr-only">{label}</dt>
          <dd className="font-medium text-foreground">
            {value}
            {detail && (
              <span className="ml-1 font-normal text-muted-foreground">
                · {detail}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
