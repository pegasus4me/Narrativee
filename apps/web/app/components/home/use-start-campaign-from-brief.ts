"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { createStudioCampaign, createStudioProject } from "@/lib/api/studio";
import { studioDraftKey } from "../billing/useStudioDrafts";

const MAX_TITLE_LENGTH = 60;
// shortcut: every brief starts as a "sales" campaign; let the strategist infer the goal once it can.
const DEFAULT_GOAL = "sales";

interface StartCampaignState {
  readonly isStarting: boolean;
  readonly error: string | null;
  readonly start: (brief: string) => Promise<void>;
}

function titleFromBrief(brief: string): string {
  const firstLine = (brief.split("\n")[0] ?? "").trim();
  return firstLine.length > MAX_TITLE_LENGTH
    ? `${firstLine.slice(0, MAX_TITLE_LENGTH - 1)}…`
    : firstLine;
}

/** Turns a plain-language brief into a campaign and opens its first creative with the brief ready to send. */
export function useStartCampaignFromBrief(brandId: string): StartCampaignState {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start(brief: string): Promise<void> {
    const text = brief.trim();
    if (!text || isStarting || !session) return;
    setIsStarting(true);
    setError(null);
    try {
      const title = titleFromBrief(text);
      const campaign = await createStudioCampaign(brandId, title, DEFAULT_GOAL);
      const creative = await createStudioProject(brandId, campaign.id, title);
      try {
        sessionStorage.setItem(
          studioDraftKey(session.user.id, creative.id),
          JSON.stringify({ team: text }),
        );
      } catch {
        /* Without storage the campaign still opens; only the prefilled brief is lost. */
      }
      window.dispatchEvent(new Event("studio-campaigns-changed"));
      router.push(`/workspace/campaigns/${campaign.id}/creatives/${creative.id}`);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not start the campaign",
      );
      setIsStarting(false);
    }
  }

  return { isStarting, error, start };
}
