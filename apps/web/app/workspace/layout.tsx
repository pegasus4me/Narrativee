"use client";

import { UsageProvider } from "../components/billing/UsageProvider";
import AuthGuard from "../components/commons/AuthGuard";
import SidebarNav from "../components/commons/sideBar";
import { Suspense } from "react";
import { Funnel_Sans } from "next/font/google";
import { usePathname } from "next/navigation";
import { BrandProvider } from "../components/workspace/BrandProvider";
import BrandScanDialog from "../components/workspace/BrandScanDialog";
import WorkspaceHeader from "../components/workspace/WorkspaceHeader";
import { useDarkTheme } from "../components/workspace/use-dark-theme";
import { WORKSPACE_CONTENT_ID } from "../components/studio/StudioPanel";

const funnelSans = Funnel_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-funnel-sans",
});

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
            <div
              className={`${funnelSans.variable} flex h-screen min-h-0 flex-col overflow-hidden font-sans [--font-sans:var(--font-funnel-sans),ui-sans-serif,system-ui,sans-serif]`}
            >
              <div className="min-h-0 flex-1">
                {isStudioProject || isOnboarding ? (
                  <main className="h-full w-full overflow-y-auto bg-background">
                    {children}
                  </main>
                ) : (
                  <div className="group/shell flex h-full w-full overflow-hidden bg-zinc-50 text-foreground dark:bg-[#101010]">
                    <div className="flex flex-col">
                      <SidebarNav fill />
                    </div>
                    <div
                      id={WORKSPACE_CONTENT_ID}
                      className="relative flex min-w-0 flex-1 flex-col overflow-hidden my-2 mr-2 rounded-r-2xl border border-line bg-white group-has-[[data-sidebar-collapsed=true]]/shell:rounded-l-2xl dark:bg-background"
                    >
                      <WorkspaceHeader
                        title={
                          pathname === "/workspace/campaigns"
                            ? "Home"
                            : pathname.startsWith("/workspace/campaigns")
                              ? "Campaigns"
                              : pathname === "/workspace/brand-brain"
                                ? "Brand brain"
                                : pathname === "/workspace/ads"
                                  ? "Ads"
                                  : pathname === "/workspace"
                                    ? "Overview"
                                    : pathname === "/workspace/integrations"
                                      ? "Connections"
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
