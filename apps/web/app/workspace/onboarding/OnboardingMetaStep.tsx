import { useEffect, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import MetaAdAccountPicker from "@/app/components/workspace/MetaAdAccountPicker";
import MetaConnectResult from "@/app/components/workspace/MetaConnectResult";
import { useLanguage } from "@/app/components/providers/language-context";
import {
  connectMeta,
  getMetaConnection,
  type MetaConnectionStatus,
} from "@/lib/api/meta";
import { META_LOGO_URL } from "@/lib/social-platform-logos";

/** Optional onboarding step: connect the brand's Meta ad account, or move on. */
export default function OnboardingMetaStep({
  brandId,
  result,
  onContinue,
}: {
  brandId: string;
  result: string | null;
  onContinue: () => void;
}) {
  const { t } = useLanguage();
  const [status, setStatus] = useState<MetaConnectionStatus | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMetaConnection(brandId)
      .then((next) => !cancelled && setStatus(next))
      .catch(
        (cause: unknown) =>
          !cancelled &&
          setError(cause instanceof Error ? cause.message : "Could not load Meta."),
      )
      .finally(() => !cancelled && setBusy(false));
    return () => {
      cancelled = true;
    };
  }, [brandId]);

  async function connect() {
    setBusy(true);
    setError(null);
    try {
      const { url } = await connectMeta(brandId, "onboarding");
      window.location.assign(url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please retry.");
      setBusy(false);
    }
  }

  const connection = status?.connection;
  const isConnected = Boolean(connection && !connection.expired);
  return (
    <div className="space-y-6">
      <MetaConnectResult result={result} />
      <div className="mx-auto flex max-w-sm items-center justify-between gap-4">
        <span className="flex items-center gap-3 font-medium">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={META_LOGO_URL}
            alt=""
            aria-hidden="true"
            className="h-9 w-9 object-contain"
          />
          Meta Ads
        </span>
        <Button
          variant="outline"
          disabled={busy || isConnected || !status?.configured}
          onClick={() => void connect()}
        >
          {isConnected ? (
            <>
              <Check size={16} aria-hidden="true" /> {t("Connected")}
            </>
          ) : (
            t("Connect Meta Ads")
          )}
        </Button>
      </div>
      {status && !status.configured && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          {t("Meta connection is not configured yet.")}
        </p>
      )}
      {error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      )}
      {connection && isConnected && (
        <div className="mx-auto max-w-sm">
          <MetaAdAccountPicker
            brandId={brandId}
            selectedAccountId={connection.adAccountId}
            onSelected={(account) =>
              setStatus({
                ...status!,
                connection: {
                  ...connection,
                  adAccountId: account.id,
                  adAccountName: account.name,
                },
              })
            }
          />
        </div>
      )}
      <Button
        size="lg"
        onClick={onContinue}
        className="mx-auto flex w-full max-w-sm"
      >
        {t("Continue")} <ArrowRight size={17} aria-hidden="true" />
      </Button>
    </div>
  );
}
