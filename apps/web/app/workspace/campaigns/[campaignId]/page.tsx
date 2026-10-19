"use client";

import { useParams } from "next/navigation";
import CampaignWorkspace from "@/app/components/studio/CampaignWorkspace";

export default function CampaignPage() {
  const { campaignId } = useParams<{ campaignId: string }>();
  return <CampaignWorkspace campaignId={campaignId} />;
}
