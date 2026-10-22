"use client";

import { UsageProvider } from "../components/billing/UsageProvider";
import AuthGuard from "../components/commons/AuthGuard";
import SidebarNav from "../components/commons/sideBar";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { BrandProvider } from "../components/workspace/BrandProvider";
import BrandScanDialog from "../components/workspace/BrandScanDialog";
import WorkspaceHeader from "../components/workspace/WorkspaceHeader";
import { Megaphone } from "lucide-react";
import { useLanguage } from "../components/providers/language-context";

export default function WorkspaceLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): React.ReactNode {
  const { t } = useLanguage();
  const pathname = usePathname();
  const isStudioProject = pathname.startsWith("/workspace/studio/");
  const isOnboarding = pathname === "/workspace/onboarding";

  return (
    <Suspense fallback={null}>
      <BrandProvider>
        <BrandScanDialog />
        <AuthGuard>
          <UsageProvider>
            <div className="flex h-screen min-h-0 flex-col overflow-hidden">
              <div
                role="status"
                className="flex min-h-9 shrink-0 items-center justify-center gap-2 bg-tertiary px-3 py-1.5 text-center text-xs font-medium text-background sm:text-sm"
              >
                <Megaphone size={15} className="shrink-0" />
                <span>
                  <strong>{t("Announcement")}:</strong>{" "}
                  {t("TikTok is coming soon")}
                </span>
              </div>
              <div className="min-h-0 flex-1">
                {isStudioProject || isOnboarding ? (
                  <main className="h-full w-full overflow-y-auto bg-background">
                    {children}
                  </main>
                ) : (
                  <div className="flex h-full w-full overflow-hidden bg-white text-foreground">
                    <div className="flex flex-col border-r border-zinc-200 bg-white">
                      <SidebarNav fill />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <WorkspaceHeader
                        title={
                          pathname.startsWith("/workspace/campaigns")
                            ? "Campaigns"
                            : pathname === "/workspace/brand-brain"
                              ? "Brand brain"
                              : pathname === "/workspace/ads"
                                ? "Ads"
                                : pathname === "/workspace"
                                  ? "Overview"
                                  : pathname === "/workspace/integrations"
                                    ? "Integrations"
                                    : "Studio"
                        }
                      />
                      <main className="min-h-0 flex-1 overflow-y-auto bg-white dark:bg-[#111111]">
                        {children}
                      </main>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </UsageProvider>
        </AuthGuard>
      </BrandProvider>
    </Suspense>
  );
}
