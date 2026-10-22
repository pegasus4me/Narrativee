"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  getMetaAdAccounts,
  selectMetaAdAccount,
  type MetaAdAccount,
} from "@/lib/api/meta";

export default function MetaAdAccountPicker({
  brandId,
  selectedAccountId,
  onSelected,
}: {
  brandId: string;
  selectedAccountId: string | null;
  onSelected: (account: MetaAdAccount) => void;
}) {
  const [accounts, setAccounts] = useState<MetaAdAccount[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState(selectedAccountId ?? "");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setBusy(true);
    setError(null);
    getMetaAdAccounts(brandId)
      .then((page) => {
        if (cancelled) return;
        setAccounts(page.accounts);
        setCursor(page.cursor);
      })
      .catch((cause: unknown) => {
        if (!cancelled)
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load ad accounts.",
          );
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [brandId, revision]);

  async function act(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 space-y-3">
      <label htmlFor="meta-ad-account" className="block text-sm font-medium">
        Ad account
      </label>
      <select
        id="meta-ad-account"
        value={selected}
        disabled={busy || !accounts.length}
        onChange={(event) => {
          setSelected(event.target.value);
          setSaved(false);
        }}
        className="w-full rounded-lg border border-border bg-background p-2 text-sm"
      >
        <option value="">Choose an ad account</option>
        {selectedAccountId &&
          !accounts.some((account) => account.id === selectedAccountId) && (
            <option value={selectedAccountId}>{selectedAccountId}</option>
          )}
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name} ({account.id}) · {account.currency}
          </option>
        ))}
      </select>
      {!busy && !error && !accounts.length && (
        <p className="text-sm text-muted-foreground">
          No ad accounts were shared. Reconnect Meta and grant access to an ad
          account.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          size="sm"
          disabled={busy || !selected || selected === selectedAccountId}
          onClick={() =>
            void act(async () => {
              const { account } = await selectMetaAdAccount(brandId, selected);
              onSelected(account);
              setSaved(true);
            })
          }
        >
          Save ad account
        </Button>
        {cursor && (
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() =>
              void act(async () => {
                const page = await getMetaAdAccounts(brandId, cursor);
                setAccounts((previous) => [
                  ...new Map(
                    [...previous, ...page.accounts].map((account) => [
                      account.id,
                      account,
                    ]),
                  ).values(),
                ]);
                setCursor(page.cursor);
              })
            }
          >
            Load more accounts
          </Button>
        )}
      </div>
      {busy && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading ad accounts…
        </p>
      )}
      {saved && (
        <p role="status" className="text-sm">
          Ad account saved.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}{" "}
          <button
            type="button"
            disabled={busy}
            onClick={() => setRevision((value) => value + 1)}
            className="underline"
          >
            Retry
          </button>
        </p>
      )}
    </div>
  );
}
