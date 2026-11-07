"use client";

import Header from "./Header";
import LandingFooter from "../landing/LandingFooter";

/** Light marketing page frame: site header, a centered column and the footer. */
export default function MarketingShell({
  children,
}: Readonly<{ children: React.ReactNode }>): React.ReactNode {
  return (
    <div className="min-h-dvh overflow-x-clip bg-white text-[#171717] [color-scheme:light] font-sans antialiased">
      <Header />
      <main className="mx-auto w-[calc(100%-32px)] max-w-[1040px] pb-16">
        {children}
      </main>
      <LandingFooter />
    </div>
  );
}
