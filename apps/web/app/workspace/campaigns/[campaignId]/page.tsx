"use client";

import { useParams } from "next/navigation";
import { CampaignSession } from "@/app/components/campaign-session";

export default function CampaignPage() {
  const { campaignId } = useParams<{ campaignId: string }>();
  return <CampaignSession campaignId={campaignId} />;
}
