"use client";
import { useCallback, useRef, useState } from "react";
import {
  StudioStreamError,
  streamStudioApproval,
  streamStudioCreatorMessage,
  type CampaignGeneration,
} from "@/lib/api/studio";
import { importAdReference } from "@/lib/api/ad-references";
import { getBrandBrain } from "@/lib/api/brand-brain";
import type { CreativeAngle } from "@/lib/api/harness";
import type { CampaignOutput } from "@/lib/studio-outputs";
import { pendingProposal } from "@/lib/studio-pending-proposal";
import {
  ANGLE_CREATIVE_VARIANTS,
  MAX_GENERATION_REFERENCES,
  MISSING_PRODUCT_PHOTO,
  angleCreativeOutputs,
  angleVariationOffset,
  buildAngleCreativeBrief,
  productPhotoReferenceIds,
  type AngleReference,
  type CompetitorHighlight,
  type ReferenceAd,
} from "@/lib/angle-creative-brief";

// Long enough for a clarifying question, short enough to sit under the button.
const MAX_TEAM_REPLY_CHARS = 400;
// One retry absorbs a transient failure without hiding a persistent one.
const ATTEMPTS_PER_VARIANT = 2;
// Ad Library images expire; autopilot falls back to the next ranked ads.
const AUTOPILOT_REFERENCE_ATTEMPTS = 3;
// The Studio makes one creative job per project at a time; a busy team is waited out, not reported.
const CREATOR_BUSY = "CREATOR_BUSY";
const BUSY_RETRY_MS = 20_000;
// Longer than one angle's three variants with their image reviews.
const MAX_BUSY_WAIT_MS = 45 * 60_000;
const EXPIRED_REFERENCE =
  "A reference ad's image is no longer available. Pick another ad or re-run the research.";

export type AngleCreativeStatus =
  | { state: "queued" }
  | { state: "running"; variant: number; total: number }
  | {
      state: "done";
      generated: number;
      total: number;
      basedOn: readonly string[];
      lastError?: string;
    }
  | { state: "error"; message: string };

/** Runs the work, retrying while the Studio says another creative job is still running. */
async function waitWhileTeamIsBusy(
  work: () => Promise<void>,
  onWaiting: () => void,
): Promise<void> {
  const deadline = Date.now() + MAX_BUSY_WAIT_MS;
  for (;;) {
    try {
      return await work();
    } catch (cause) {
      const isBusy =
        cause instanceof StudioStreamError && cause.code === CREATOR_BUSY;
      if (!isBusy || Date.now() > deadline) throw cause;
      onWaiting();
      await new Promise((resolve) => setTimeout(resolve, BUSY_RETRY_MS));
    }
  }
}

function errorMessage(cause: unknown): string {
  return cause instanceof Error
    ? cause.message
    : "The creatives could not be generated.";
}

/**
 * Sends an approved angle to the Studio creative team, one variant per
 * request, and tracks each angle's progress. A failed variant is retried once
 * and never stops the next ones. Generated images are stored server-side.
 */
export function useAngleCreatives(
  projectId: string,
  brandId: string | null,
  productId: string | null,
  onGenerated?: () => void,
) {
  const [statuses, setStatuses] = useState<Record<string, AngleCreativeStatus>>(
    {},
  );
  const isGenerating = Object.values(statuses).some(
    (status) => status.state === "running" || status.state === "queued",
  );
  // The formats every angle is generated in; each extra format costs more credits.
  const [outputs, setOutputs] = useState<CampaignOutput[]>(angleCreativeOutputs);
  // Angles generate one after another, in the order their buttons were clicked.
  const queue = useRef<Promise<void>>(Promise.resolve());

  // With a product selected, the Studio needs at least one of its photos as a reference.
  const productGeneration =
    useCallback(async (): Promise<CampaignGeneration> => {
      if (!productId || !brandId) return { referenceIds: [] };
      const { assets } = await getBrandBrain(brandId);
      const referenceIds = productPhotoReferenceIds(assets, productId);
      if (!referenceIds.length) throw new Error(MISSING_PRODUCT_PHOTO);
      return { productId, referenceIds };
    }, [brandId, productId]);

  const importReference = useCallback(
    async (
      reference: AngleReference,
    ): Promise<{ id: string; highlight: CompetitorHighlight }> => {
      if (reference.source === "imported")
        return {
          id: reference.id,
          highlight: { advertiser: reference.advertiser, signal: "", text: "" },
        };
      const image = await importAdReference(projectId, reference.ad.imageUrl);
      return { id: image.id, highlight: reference.ad };
    },
    [projectId],
  );

  // Picked references must all attach; without picks, the research ranking stands in for the user's taste.
  const attachReferences = useCallback(
    async (
      picked: readonly AngleReference[],
      candidates: readonly ReferenceAd[],
    ) => {
      if (picked.length)
        return Promise.all(picked.map(importReference)).catch(() => {
          throw new Error(EXPIRED_REFERENCE);
        });
      for (const ad of candidates.slice(0, AUTOPILOT_REFERENCE_ATTEMPTS)) {
        try {
          return [await importReference({ source: "research", ad })];
        } catch {
          // Try the next ranked ad.
        }
      }
      return [];
    },
    [importReference],
  );

  // Proposes one variant, then approves it so the Studio renders its images.
  const generateVariant = useCallback(
    async (
      brief: string,
      generation: CampaignGeneration,
      formats: CampaignOutput[],
    ) => {
      const reply = await streamStudioCreatorMessage(
        projectId,
        brief,
        () => undefined,
        () => undefined,
        "team",
        undefined,
        formats,
        generation,
      );
      const proposal = pendingProposal(reply);
      // Without a proposal the team asked something; show its own words under the button.
      if (!proposal)
        throw new Error(
          reply.assistantMessage.content.slice(0, MAX_TEAM_REPLY_CHARS),
        );
      // The angle is already approved, so the team's proposal is approved too.
      await streamStudioApproval(
        projectId,
        proposal.id,
        "approve",
        "",
        () => undefined,
        () => undefined,
        () => undefined,
      );
    },
    [projectId],
  );

  const runAngle = useCallback(
    async (
      angle: CreativeAngle,
      picked: readonly AngleReference[],
      candidates: readonly ReferenceAd[],
      formats: CampaignOutput[],
    ) => {
      const setStatus = (status: AngleCreativeStatus) =>
        setStatuses((current) => ({ ...current, [angle.id]: status }));
      let generation: CampaignGeneration;
      let references: Awaited<ReturnType<typeof attachReferences>>;
      try {
        const product = await productGeneration();
        // Each angle follows a different ranked ad, so they do not all copy the same layout.
        const start = angleVariationOffset(angle.id) % (candidates.length || 1);
        references = await attachReferences(picked, [
          ...candidates.slice(start),
          ...candidates.slice(0, start),
        ]);
        const styleReferenceIds = references.map(({ id }) => id);
        generation = {
          ...product,
          referenceIds: [
            ...product.referenceIds.slice(
              0,
              MAX_GENERATION_REFERENCES - styleReferenceIds.length,
            ),
            ...styleReferenceIds,
          ],
          styleReferenceIds,
        };
      } catch (cause) {
        setStatus({ state: "error", message: errorMessage(cause) });
        return;
      }
      const highlights = references.map(({ highlight }) => highlight);
      let generated = 0;
      let lastError: string | undefined;
      // The Studio runs one generation per project at a time.
      for (let variant = 1; variant <= ANGLE_CREATIVE_VARIANTS; variant++) {
        const brief = buildAngleCreativeBrief(angle, highlights);
        let cannotRetry = false;
        for (let attempt = 1; attempt <= ATTEMPTS_PER_VARIANT; attempt++) {
          try {
            await waitWhileTeamIsBusy(
              () => {
                setStatus({
                  state: "running",
                  variant,
                  total: ANGLE_CREATIVE_VARIANTS,
                });
                return generateVariant(brief, generation, formats);
              },
              () => setStatus({ state: "queued" }),
            );
            generated++;
            onGenerated?.();
            break;
          } catch (cause) {
            lastError = errorMessage(cause);
            // Coded errors (credits, plan limits, a creative job already running) do not clear on a retry.
            cannotRetry = cause instanceof StudioStreamError && !!cause.code;
            if (cannotRetry) break;
          }
        }
        if (cannotRetry) break;
      }
      setStatus(
        generated
          ? {
              state: "done",
              generated,
              total: ANGLE_CREATIVE_VARIANTS,
              basedOn: highlights.map(({ advertiser }) => advertiser),
              ...(generated < ANGLE_CREATIVE_VARIANTS ? { lastError } : {}),
            }
          : { state: "error", message: lastError ?? errorMessage(null) },
      );
    },
    [productGeneration, attachReferences, generateVariant, onGenerated],
  );

  const generate = useCallback(
    (
      angle: CreativeAngle,
      picked: readonly AngleReference[],
      candidates: readonly ReferenceAd[],
    ): Promise<void> => {
      const formats = outputs;
      setStatuses((current) => ({
        ...current,
        [angle.id]: { state: "queued" },
      }));
      const next = queue.current.then(() =>
        runAngle(angle, picked, candidates, formats),
      );
      queue.current = next.catch(() => undefined);
      return next;
    },
    [runAngle, outputs],
  );

  return { statuses, isGenerating, generate, outputs, setOutputs };
}
