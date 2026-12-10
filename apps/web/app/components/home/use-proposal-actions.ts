"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { steerCreativeHarness } from "@/lib/api/harness";
import {
  dismissStrategistProposal,
  startStrategistProposal,
} from "@/lib/api/strategist";
import { leaveBrief } from "../studio/brief-handoff";

interface ProposalActions {
  /** The proposal being started or set aside, so its buttons wait. */
  readonly busyId: string | null;
  readonly error: string | null;
  start(proposalId: string): Promise<void>;
  dismiss(proposalId: string): Promise<void>;
}

/** Starts a proposed test (its campaign, creative and research) or sets it aside. */
export function useProposalActions(
  brandId: string,
  onDecided: (proposalId: string) => void,
): ProposalActions {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(
    proposalId: string,
    action: () => Promise<void>,
  ): Promise<void> {
    if (busyId) return;
    setBusyId(proposalId);
    setError(null);
    try {
      await action();
      onDecided(proposalId);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Something went wrong. Please retry.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return {
    busyId,
    error,
    start: (proposalId) =>
      run(proposalId, async () => {
        const started = await startStrategistProposal(brandId, proposalId);
        // Research needs a product and competitors with a Meta page; without them the creative opens with the brief ready.
        await steerCreativeHarness(started.projectId, started.brief).catch(() =>
          leaveBrief(started.projectId, started.brief),
        );
        window.dispatchEvent(new Event("studio-campaigns-changed"));
        router.push(
          `/workspace/campaigns/${started.campaignId}/creatives/${started.projectId}`,
        );
      }),
    dismiss: (proposalId) =>
      run(proposalId, async () => {
        await dismissStrategistProposal(brandId, proposalId);
      }),
  };
}
