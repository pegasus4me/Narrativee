"use client";

import { useEffect, useState } from "react";
import { getBrandBrain, getBusinessContext } from "@/lib/api/brand-brain";
import { getMetaConnection, type MetaConnectionStatus } from "@/lib/api/meta";
import type { MetaSetup } from "./getting-started-steps";

interface SetupState {
  readonly hasBrandBrain: boolean;
  readonly meta: MetaSetup;
}

function metaSetup(status: MetaConnectionStatus | null): MetaSetup {
  if (!status?.configured) return "unavailable";
  if (!status.connection || status.connection.expired) return "disconnected";
  return status.connection.adAccountId ? "ready" : "needs_account";
}

/** Loads the Brand Brain and Meta setup state the checklist needs; null while loading. */
export function useGettingStarted(brandId: string): SetupState | null {
  const [state, setState] = useState<SetupState | null>(null);

  useEffect(() => {
    let isCancelled = false;
    setState(null);
    // A failed check counts as "not done" rather than breaking Home.
    void Promise.allSettled([
      getBrandBrain(brandId),
      getBusinessContext(brandId),
      getMetaConnection(brandId),
    ]).then(([brain, context, meta]) => {
      if (isCancelled) return;
      const hasProducts =
        brain.status === "fulfilled" &&
        (brain.value?.products?.length ?? 0) > 0;
      const hasAudience =
        context.status === "fulfilled" &&
        Boolean(context.value?.customerProfile?.trim());
      setState({
        hasBrandBrain: hasProducts && hasAudience,
        meta: metaSetup(meta.status === "fulfilled" ? meta.value : null),
      });
    });
    return () => {
      isCancelled = true;
    };
  }, [brandId]);

  return state;
}
