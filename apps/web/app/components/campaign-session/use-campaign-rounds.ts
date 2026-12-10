"use client";

import { useCallback, useEffect, useState } from "react";
import { getBrandBrain } from "@/lib/api/brand-brain";
import {
  listStudioCampaigns,
  listStudioCreatives,
  listStudioProjects,
  type StudioCampaign,
  type StudioChat,
  type StudioCreativeSummary,
} from "@/lib/api/studio";
import { useLanguage } from "../providers/language-context";

/** A campaign as its rounds: each creative of the campaign is one round, oldest first. */
export interface CampaignRounds {
  readonly campaign: StudioCampaign | null;
  readonly rounds: readonly StudioChat[];
  readonly creatives: readonly StudioCreativeSummary[];
  readonly products: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
  }>;
  readonly loading: boolean;
  readonly error: string | null;
  /** Reads everything again, keeping what is on screen. */
  readonly reload: () => void;
}

/** Loads a campaign, its rounds, their ads and the brand's products, and reloads when campaigns change. */
export function useCampaignRounds(
  brandId: string | null,
  campaignId: string,
): CampaignRounds {
  const { t } = useLanguage();
  const [state, setState] = useState<Omit<CampaignRounds, "reload">>({
    campaign: null,
    rounds: [],
    creatives: [],
    products: [],
    loading: true,
    error: null,
  });
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    window.addEventListener("studio-campaigns-changed", reload);
    return () => window.removeEventListener("studio-campaigns-changed", reload);
  }, [reload]);

  useEffect(() => {
    if (!brandId) return;
    const controller = new AbortController();
    Promise.all([
      listStudioCampaigns(brandId, controller.signal),
      listStudioProjects(brandId, controller.signal),
      listStudioCreatives(brandId, controller.signal),
      getBrandBrain(brandId),
    ])
      .then(([campaigns, projects, creatives, brain]) => {
        if (controller.signal.aborted) return;
        const rounds = projects
          .filter((project) => project.campaignId === campaignId)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        const roundIds = new Set(rounds.map(({ id }) => id));
        setState({
          campaign: campaigns.find(({ id }) => id === campaignId) ?? null,
          rounds,
          creatives: creatives.filter(({ projectId }) =>
            roundIds.has(projectId),
          ),
          products: (brain.products ?? []).map(({ id, name }) => ({
            id,
            name,
          })),
          loading: false,
          error: null,
        });
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setState((current) => ({
          ...current,
          loading: false,
          error:
            cause instanceof Error
              ? cause.message
              : t("Could not load the campaign"),
        }));
      });
    return () => controller.abort();
  }, [brandId, campaignId, revision, t]);

  return { ...state, reload };
}
