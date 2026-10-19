"use client";

import { useParams } from "next/navigation";
import CampaignCreativeWorkspace from "@/app/components/studio/CampaignCreativeWorkspace";

export default function CampaignCreativePage() {
  const { campaignId, creativeId } = useParams<{
    campaignId: string;
    creativeId: string;
  }>();
  return (
    <CampaignCreativeWorkspace
      campaignId={campaignId}
      creativeId={creativeId}
    />
  );
}
