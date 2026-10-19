"use client";

import { UsageProvider } from "../components/billing/UsageProvider";
import AuthGuard from "../components/commons/AuthGuard";
import SidebarNav from "../components/commons/sideBar";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { BrandProvider } from "../components/workspace/BrandProvider";
import BrandScanDialog from "../components/workspace/BrandScanDialog";
import WorkspaceHeader from "../components/workspace/WorkspaceHeader";

export default function WorkspaceLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): React.ReactNode {
  const pathname = usePathname();
  const isStudioProject = pathname.startsWith("/workspace/studio/");
  const isOnboarding = pathname === "/workspace/onboarding";

  return (
    <Suspense fallback={null}>
      <BrandProvider>
        <BrandScanDialog />
        <AuthGuard>
          <UsageProvider>
            {isStudioProject || isOnboarding ? (
              <main className="h-screen w-full overflow-y-auto bg-background">
                {children}
              </main>
            ) : (
              <div className="flex h-screen w-full overflow-hidden bg-white text-foreground">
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
                              : "Studio"
                    }
                  />
                  <main className="min-h-0 flex-1 overflow-y-auto bg-white dark:bg-[#111111]">
                    {children}
                  </main>
                </div>
              </div>
            )}
          </UsageProvider>
        </AuthGuard>
      </BrandProvider>
    </Suspense>
  );
}
