"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Button from "@/components/ui/button";
import { CreditStatus, useUsage } from "../billing/UsageProvider";
import { useLanguage } from "../providers/language-context";
import { useBrands } from "./BrandProvider";
import MonitoringToggle from "./MonitoringToggle";
import { authClient } from "@/lib/auth-client";
import { listStudioCampaigns, listStudioProjects } from "@/lib/api/studio";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/motion/breadcrumb";

export default function WorkspaceHeader({ title }: { title: string }) {
  const { t } = useLanguage();
  const { openUpgrade } = useUsage();
  const pathname = usePathname() ?? "";
  const { active } = useBrands();
  const { data: session } = authClient.useSession();
  const firstName = session?.user.name?.trim().split(/\s+/)[0];
  const greeting = firstName
    ? `${t("Welcome back")}, ${firstName}`
    : t("Welcome back");
  const campaignRoute = pathname.match(
    /^\/workspace\/campaigns\/([^/]+)(?:\/creatives\/([^/]+))?$/,
  );
  const campaignId = campaignRoute?.[1];
  const creativeId = campaignRoute?.[2];
  const [campaignName, setCampaignName] = useState<string | null>(null);
  const [creativeName, setCreativeName] = useState<string | null>(null);

  useEffect(() => {
    setCampaignName(null);
    setCreativeName(null);
    if (!campaignId || !active?.id) return;
    const controller = new AbortController();
    Promise.all([
      listStudioCampaigns(active.id, controller.signal),
      creativeId
        ? listStudioProjects(active.id, controller.signal)
        : Promise.resolve([]),
    ])
      .then(([campaigns, projects]) => {
        if (controller.signal.aborted) return;
        setCampaignName(
          campaigns.find((campaign) => campaign.id === campaignId)?.title ??
            null,
        );
        setCreativeName(
          creativeId
            ? (projects.find((project) => project.id === creativeId)?.title ??
                null)
            : null,
        );
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [active?.id, campaignId, creativeId]);

  const items =
    pathname === "/workspace/campaigns"
      ? [{ label: greeting }]
      : campaignId
        ? [
            {
              label: t("Home"),
              href: "/workspace/campaigns",
            },
            ...(creativeId
              ? [
                  {
                    label: campaignName ?? t("Campaign"),
                    href: `/workspace/campaigns/${campaignId}`,
                  },
                  { label: creativeName ?? t("Creative") },
                ]
              : [{ label: campaignName ?? t("Campaign") }]),
          ]
        : [
            { label: t("Home"), href: "/workspace/campaigns" },
            { label: t(title) },
          ];

  return (
    <header className="relative flex min-h-16 shrink-0 items-center justify-between gap-3 bg-background px-4 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap overflow-hidden text-sm">
            {items.map((item, index) => (
              <BreadcrumbItem
                key={`${item.label}-${index}`}
                className="min-w-0"
              >
                {index > 0 && <BreadcrumbSeparator>&gt;</BreadcrumbSeparator>}
                {item.href ? (
                  <BreadcrumbLink
                    render={(props) => <Link href={item.href!} {...props} />}
                    className="max-w-48 truncate"
                  >
                    {item.label}
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage className="min-w-0 truncate">
                    {item.label}
                  </BreadcrumbPage>
                )}
              </BreadcrumbItem>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
        {pathname === "/workspace/campaigns" && <MonitoringToggle />}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <CreditStatus />
        <Button size="sm" onClick={openUpgrade}>
          {t("Upgrade now")}
        </Button>
      </div>
    </header>
  );
}
