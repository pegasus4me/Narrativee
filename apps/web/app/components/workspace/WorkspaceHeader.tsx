"use client";

import Button from "@/components/ui/button";
import { CreditStatus, useUsage } from "../billing/UsageProvider";
import { useLanguage } from "../providers/language-context";

export default function WorkspaceHeader({ title }: { title: string }) {
  const { t } = useLanguage();
  const { openUpgrade } = useUsage();

  return (
    <header className="flex min-h-16 shrink-0 items-center justify-between gap-3 bg-background px-4 sm:px-6">
      <span className="min-w-0 truncate text-sm font-semibold">{t(title)}</span>
      <div className="flex shrink-0 items-center gap-2">
        <CreditStatus />
        <Button size="sm" onClick={openUpgrade}>
          {t("Upgrade now")}
        </Button>
      </div>
    </header>
  );
}
