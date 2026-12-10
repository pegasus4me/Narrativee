"use client";

import { useParams } from "next/navigation";
import { CampaignSession } from "@/app/components/campaign-session";

/** A creative is a round of its campaign; old links open the campaign's session. */
export default function CampaignCreativePage() {
  const { campaignId } = useParams<{ campaignId: string }>();
  return <CampaignSession campaignId={campaignId} />;
}
