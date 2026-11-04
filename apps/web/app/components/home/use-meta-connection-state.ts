import { useEffect, useState } from "react";
import { getMetaConnection } from "@/lib/api/meta";

/** Where a brand stands with Meta, from "never connected" to "ready to report". */
export type MetaConnectionState =
  | { readonly kind: "loading" }
  | { readonly kind: "unknown" }
  | { readonly kind: "not-connected" }
  | { readonly kind: "expired" }
  | { readonly kind: "needs-account" }
  | { readonly kind: "ready"; readonly accountName: string | null };

/** Reads the brand's Meta connection once; a failed read is `unknown`, never "not connected". */
export function useMetaConnectionState(brandId: string): MetaConnectionState {
  const [state, setState] = useState<MetaConnectionState>({ kind: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    setState({ kind: "loading" });
    getMetaConnection(brandId, controller.signal)
      .then(({ connection }) => {
        if (controller.signal.aborted) return;
        if (!connection) return setState({ kind: "not-connected" });
        if (connection.expired) return setState({ kind: "expired" });
        if (!connection.adAccountId) return setState({ kind: "needs-account" });
        setState({ kind: "ready", accountName: connection.adAccountName });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ kind: "unknown" });
      });
    return () => controller.abort();
  }, [brandId]);

  return state;
}
