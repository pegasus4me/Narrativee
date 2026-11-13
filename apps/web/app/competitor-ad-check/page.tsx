import type { Metadata } from "next";
import MarketingShell from "../components/commons/MarketingShell";
import { AdCheckTool } from "../components/ad-check";

export const metadata: Metadata = {
  title: "Competitor ad check: your competitors' longest-running Meta ads",
  description:
    "Enter your website. We find your closest competitors and show which of their Facebook and Instagram ads have been live the longest, with the angle each one leads with and a link to the ad on Meta.",
  alternates: { canonical: "/competitor-ad-check" },
  openGraph: {
    title: "Competitor ad check | Narrativee",
    url: "/competitor-ad-check",
  },
};

/** Free public tool: a competitor's active Meta ads ranked by days live. */
export default function CompetitorAdCheckPage(): React.ReactNode {
  return (
    <MarketingShell>
      <header className="pt-16 pb-10 md:pt-24">
        <h1 className="m-0 text-[clamp(2.25rem,6vw,4rem)] font-semibold leading-[1.08] tracking-[-0.045em]">
          Which of your competitors&apos; ads have run the longest?
        </h1>
        <p className="mt-6 max-w-[680px] text-lg text-[#525252] md:text-xl">
          Enter your website. We find your closest competitors, read their
          active Meta ads and rank them by days live, with the angle each one
          leads with and a link to the ad.
        </p>
      </header>
      <AdCheckTool />
    </MarketingShell>
  );
}
