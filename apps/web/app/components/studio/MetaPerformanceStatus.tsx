"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { getMetaConnection, type MetaConnectionStatus } from "@/lib/api/meta";
import { useLanguage } from "../providers/language-context";

export default function MetaPerformanceStatus({
  brandId,
}: {
  brandId: string;
}) {
  const { t } = useLanguage();
  const [status, setStatus] = useState<MetaConnectionStatus | null>(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus(null);
    setError(false);
    getMetaConnection(brandId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setStatus(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    const refresh = () => setRevision((value) => value + 1);
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
    };
  }, [brandId, revision]);

  const connection = status?.connection;
  const connected = Boolean(connection && !connection.expired);
  const label = error
    ? "Could not check Meta connection."
    : !status
      ? "Checking Meta connection…"
      : connection?.expired
        ? "Meta connection expired"
        : connected
          ? "Meta connected"
          : "Meta not connected";
  // A fully connected account needs no explanation; every other state says what to do next.
  const description = !status
    ? null
    : !status.configured
      ? "Meta connection is not configured."
      : connection?.expired
        ? "Reconnect Meta in Integrations."
        : !connected
          ? "Connect Meta in Integrations."
          : !connection?.adAccountId
            ? "Choose an ad account in Integrations."
            : null;

  const tone =
    error || connection?.expired
      ? "bg-destructive"
      : connected
        ? "bg-emerald-500"
        : "bg-muted-foreground/50";

  return (
    <div
      role="group"
      aria-label={t("Meta performance")}
      className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-normal text-muted-foreground"
    >
      <img
        src="https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/meta-color.png"
        alt=""
        className="h-4 w-4 shrink-0 object-contain"
      />
      <p
        role={error ? "alert" : "status"}
        className="flex min-w-0 items-center gap-1.5 text-foreground"
      >
        <span
          aria-hidden="true"
          className={`size-2 shrink-0 rounded-full ${tone}`}
        />
        <span className="min-w-0 truncate">
          {t(label)}
          {connected && connection?.adAccountId && (
            <span className="text-muted-foreground">
              {" "}
              · {connection.adAccountName || connection.adAccountId}
            </span>
          )}
        </span>
      </p>
      {description && <span>{t(description)}</span>}
      <Link
        href="/workspace/integrations"
        className="inline-flex items-center gap-1 hover:text-foreground"
      >
        {t("Manage Meta")}
        <ArrowUpRight size={12} aria-hidden="true" />
      </Link>
      {error && (
        <button
          type="button"
          onClick={() => setRevision((value) => value + 1)}
          className="underline underline-offset-2"
        >
          {t("Retry")}
        </button>
      )}
    </div>
  );
}
