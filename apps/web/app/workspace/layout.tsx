"use client";

import { UsageProvider } from "../components/billing/UsageProvider";
import AuthGuard from "../components/commons/AuthGuard";
import SidebarNav from "../components/commons/sideBar";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { BrandProvider } from "../components/workspace/BrandProvider";
import BrandScanDialog from "../components/workspace/BrandScanDialog";
import WorkspaceHeader from "../components/workspace/WorkspaceHeader";
import { useDarkTheme } from "../components/workspace/use-dark-theme";
import { WORKSPACE_CONTENT_ID } from "../components/studio/StudioPanel";

export default function WorkspaceLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): React.ReactNode {
  const pathname = usePathname();
  const isStudioProject = pathname.startsWith("/workspace/studio/");
  const isOnboarding = pathname === "/workspace/onboarding";
  // Studio is still designed for a light canvas, so everything else goes dark.
  useDarkTheme(!isStudioProject);

  return (
    <Suspense fallback={null}>
      <BrandProvider>
        <BrandScanDialog />
        <AuthGuard>
          <UsageProvider>
            <div className="flex h-screen min-h-0 flex-col overflow-hidden">
              <div className="min-h-0 flex-1">
                {isStudioProject || isOnboarding ? (
                  <main className="h-full w-full overflow-y-auto bg-background">
                    {children}
                  </main>
                ) : (
                  <div className="flex h-full w-full overflow-hidden bg-white text-foreground dark:bg-background">
                    <div className="flex flex-col border-r border-zinc-200 bg-white dark:border-white/[0.08] dark:bg-background">
                      <SidebarNav fill />
                    </div>
                    <div
                      id={WORKSPACE_CONTENT_ID}
                      className="relative flex min-w-0 flex-1 flex-col"
                    >
                      <WorkspaceHeader
                        title={
                          pathname.startsWith("/workspace/campaigns")
                            ? "Campaigns"
                            : pathname === "/workspace/brand-brain"
                              ? "Brand brain"
                              : pathname === "/workspace/ads"
                                ? "Ads"
                                : pathname === "/workspace/spy"
                                  ? "Spy"
                                  : pathname === "/workspace"
                                    ? "Overview"
                                    : pathname === "/workspace/integrations"
                                      ? "Integrations"
                                      : "Studio"
                        }
                      />
                      <main className="min-h-0 flex-1 overflow-y-auto bg-white dark:bg-background">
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
