"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  connectMeta,
  disconnectMeta,
  getMetaConnection,
  type MetaConnectionStatus,
} from "@/lib/api/meta";
import MetaAdAccountPicker from "./MetaAdAccountPicker";

export default function MetaConnection({ brandId }: { brandId: string }) {
  const [status, setStatus] = useState<MetaConnectionStatus | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setBusy(true);
    setError(null);
    async function load() {
      try {
        const result = await getMetaConnection(brandId);
        if (cancelled) return;
        setStatus(result);
      } catch (cause) {
        if (!cancelled)
          setError(
            cause instanceof Error ? cause.message : "Could not load Meta.",
          );
      } finally {
        if (!cancelled) setBusy(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [brandId, revision]);

  async function act(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }

  const connection = status?.connection;
  return (
    <section
      aria-label="Meta ad account connection"
      className="max-w-2xl rounded-2xl border border-border p-6"
    >
      <div className="flex items-center gap-3">
        <img
          src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/meta-color.png"
          alt="Meta"
          className="h-7 w-7 object-contain"
        />
        <h2 className="text-lg font-semibold">Meta Ads</h2>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Connect a Meta account and choose an ad account for this brand. Access
        is read-only. Performance reports are not available yet.
      </p>
      {status && !status.configured && (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          Meta connection is not configured. Contact your workspace
          administrator.
        </p>
      )}
      {connection && (
        <div className="mt-5 space-y-2 text-sm">
          <p>
            Connected as <strong>{connection.name}</strong>
          </p>
          <p className="text-muted-foreground">
            {connection.expired
              ? "Connection expired. Reconnect to continue."
              : `Access expires ${new Date(connection.expiresAt).toLocaleDateString()}.`}
          </p>
          {connection.adAccountName && (
            <p>
              Selected account: {connection.adAccountName} (
              {connection.adAccountId})
            </p>
          )}
        </div>
      )}
      {connection && !connection.expired && status?.configured && (
        <MetaAdAccountPicker
          brandId={brandId}
          selectedAccountId={connection.adAccountId}
          onSelected={(account) =>
            setStatus({
              ...status,
              connection: {
                ...connection,
                adAccountId: account.id,
                adAccountName: account.name,
              },
            })
          }
        />
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button
          variant="outline"
          disabled={busy || !status?.configured}
          onClick={() =>
            void act(async () => {
              const { url } = await connectMeta(brandId);
              window.location.assign(url);
            })
          }
        >
          {connection ? "Reconnect Meta" : "Connect Meta"}
        </Button>
        {connection && (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() =>
              void act(async () => {
                await disconnectMeta(brandId);
                setStatus({ ...status!, connection: null });
              })
            }
          >
            Disconnect
          </Button>
        )}
      </div>
      {busy && (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          Loading Meta connection…
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
          <button
            type="button"
            disabled={busy}
            onClick={() => setRevision((value) => value + 1)}
            className="ml-2 underline"
          >
            Retry
          </button>
        </p>
      )}
    </section>
  );
}
