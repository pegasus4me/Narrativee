"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { getMetaConnection, type MetaConnectionStatus } from "@/lib/api/meta";
import { useLanguage } from "../providers/language-context";

/** The single most useful next step for Home, or null when nothing needs the user. */
function nextStep(status: MetaConnectionStatus): string | null {
  if (!status.configured) return null;
  if (!status.connection) return "Connect Meta to see which ads perform best";
  if (status.connection.expired)
    return "Your Meta connection expired — reconnect it";
  if (!status.connection.adAccountId)
    return "Choose a Meta ad account to track results";
  return null;
}

/** One quiet line on Home that appears only when the user has something to do. */
export default function HomeNudge({ brandId }: { brandId: string }) {
  const { t } = useLanguage();
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setMessage(null);
    getMetaConnection(brandId, controller.signal)
      .then((status) => {
        if (!controller.signal.aborted) setMessage(nextStep(status));
      })
      // A failed check must not clutter Home; the Integrations page reports it.
      .catch(() => undefined);
    return () => controller.abort();
  }, [brandId]);

  if (!message) return null;

  return (
    <Link
      href="/workspace/integrations"
      className="group inline-flex w-fit items-center gap-2 rounded-full border border-border bg-muted/40 px-3.5 py-1.5 text-sm text-foreground hover:bg-muted transition-colors"
    >
      {t(message)}
      <ArrowRight
        size={14}
        aria-hidden="true"
        className="transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}
