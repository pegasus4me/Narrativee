"use client";
import { useCallback, useState } from "react";
import {
  StudioStreamError,
  streamStudioApproval,
  streamStudioCreatorMessage,
} from "@/lib/api/studio";
import { getBrandBrain } from "@/lib/api/brand-brain";
import type { CreativeAngle } from "@/lib/api/harness";
import { pendingProposal } from "@/lib/studio-pending-proposal";
import {
  ANGLE_CREATIVE_VARIANTS,
  MISSING_PRODUCT_PHOTO,
  angleCreativeOutputs,
  buildAngleCreativeBrief,
  productPhotoReferenceIds,
  type CompetitorHighlight,
} from "@/lib/angle-creative-brief";

// Long enough for a clarifying question, short enough to sit under the button.
const MAX_TEAM_REPLY_CHARS = 400;
// One retry absorbs a transient failure without hiding a persistent one.
const ATTEMPTS_PER_VARIANT = 2;

export type AngleCreativeStatus =
  | { state: "running"; variant: number; total: number }
  | { state: "done"; generated: number; total: number; lastError?: string }
  | { state: "error"; message: string };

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
    (status) => status.state === "running",
  );

  // With a product selected, the Studio needs at least one of its photos as a reference.
  const productGeneration = useCallback(async () => {
    if (!productId || !brandId) return { referenceIds: [] };
    const { assets } = await getBrandBrain(brandId);
    const referenceIds = productPhotoReferenceIds(assets, productId);
    if (!referenceIds.length) throw new Error(MISSING_PRODUCT_PHOTO);
    return { productId, referenceIds };
  }, [brandId, productId]);

  // Proposes one variant, then approves it so the Studio renders its images.
  const generateVariant = useCallback(
    async (
      brief: string,
      generation: Awaited<ReturnType<typeof productGeneration>>,
    ) => {
      const reply = await streamStudioCreatorMessage(
        projectId,
        brief,
        () => undefined,
        () => undefined,
        "team",
        undefined,
        angleCreativeOutputs(),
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

  const generate = useCallback(
    async (
      angle: CreativeAngle,
      competitors: readonly CompetitorHighlight[],
    ) => {
      const setStatus = (status: AngleCreativeStatus) =>
        setStatuses((current) => ({ ...current, [angle.id]: status }));
      let generation: Awaited<ReturnType<typeof productGeneration>>;
      try {
        generation = await productGeneration();
      } catch (cause) {
        setStatus({ state: "error", message: errorMessage(cause) });
        return;
      }
      let generated = 0;
      let lastError: string | undefined;
      // The Studio runs one generation per project at a time.
      for (let variant = 1; variant <= ANGLE_CREATIVE_VARIANTS; variant++) {
        setStatus({
          state: "running",
          variant,
          total: ANGLE_CREATIVE_VARIANTS,
        });
        const brief = buildAngleCreativeBrief(angle, competitors, variant);
        let billingBlocked = false;
        for (let attempt = 1; attempt <= ATTEMPTS_PER_VARIANT; attempt++) {
          try {
            await generateVariant(brief, generation);
            generated++;
            onGenerated?.();
            break;
          } catch (cause) {
            lastError = errorMessage(cause);
            // Credits or plan limits will not recover on a retry.
            billingBlocked = cause instanceof StudioStreamError && !!cause.code;
            if (billingBlocked) break;
          }
        }
        if (billingBlocked) break;
      }
      setStatus(
        generated
          ? {
              state: "done",
              generated,
              total: ANGLE_CREATIVE_VARIANTS,
              ...(generated < ANGLE_CREATIVE_VARIANTS ? { lastError } : {}),
            }
          : { state: "error", message: lastError ?? errorMessage(null) },
      );
    },
    [productGeneration, generateVariant, onGenerated],
  );

  return { statuses, isGenerating, generate };
}
