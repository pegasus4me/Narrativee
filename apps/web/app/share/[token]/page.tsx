import type { Metadata } from "next";
import SharedCampaignView from "@/app/components/share/SharedCampaignView";

export const metadata: Metadata = {
  title: "Shared campaign",
  // Share links are private by obscurity; keep them out of search results.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Public, read-only campaign opened from a share link. */
export default async function SharedCampaignPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <SharedCampaignView token={token} />;
}
