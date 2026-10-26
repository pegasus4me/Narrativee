"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, Copy, Link2, LoaderCircle, X } from "lucide-react";
import { toast } from "sonner";
import { shareStudioCampaign, unshareStudioCampaign } from "@/lib/api/studio";
import { useLanguage } from "../providers/language-context";

const COPIED_FEEDBACK_MS = 1500;

const shareUrl = (token: string) => `${window.location.origin}/share/${token}`;

/**
 * Lets the owner create, copy and turn off a public read-only link to a campaign.
 */
export default function CampaignShareButton({
  campaignId,
  shareToken: initialToken,
}: {
  campaignId: string;
  shareToken: string | null;
}) {
  const { t } = useLanguage();
  const [shareToken, setShareToken] = useState(initialToken);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy(token: string) {
    await navigator.clipboard.writeText(shareUrl(token));
    setCopied(true);
    window.setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
  }

  async function run(action: () => Promise<void>, failure: string) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t(failure));
    } finally {
      setBusy(false);
    }
  }

  const createLink = () =>
    run(async () => {
      const { shareToken: token } = await shareStudioCampaign(campaignId);
      setShareToken(token);
      await copy(token).catch(() => undefined);
    }, "Could not create the link");

  const turnOff = () =>
    run(async () => {
      await unshareStudioCampaign(campaignId);
      setShareToken(null);
      toast.success(t("Link turned off"));
    }, "Could not turn off the link");

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Link2 size={16} aria-hidden="true" />
          {t("Share")}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1200] bg-black/30 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[1201] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-white p-6 text-ink shadow-overlay">
          <Dialog.Title className="text-lg font-semibold">
            {t("Share campaign")}
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-ink-2">
            {t(
              "Anyone with the link can view this campaign's creatives and research without logging in. They cannot edit anything.",
            )}
          </Dialog.Description>
          <Dialog.Close
            aria-label={t("Close")}
            className="absolute right-4 top-4 rounded p-1 text-ink-3 hover:bg-hover-2"
          >
            <X size={18} />
          </Dialog.Close>
          {shareToken ? (
            <div className="mt-5 space-y-4">
              <div className="flex gap-2">
                <input
                  readOnly
                  aria-label={t("Share link")}
                  value={shareUrl(shareToken)}
                  onFocus={(event) => event.currentTarget.select()}
                  className="min-w-0 flex-1 rounded-lg border border-border bg-muted px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => void copy(shareToken)}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90"
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {t(copied ? "Link copied!" : "Copy link")}
                </button>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void turnOff()}
                className="text-sm font-medium text-destructive hover:underline disabled:opacity-50"
              >
                {t("Turn off link")}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void createLink()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background hover:opacity-90 disabled:opacity-50"
            >
              {busy ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <Link2 size={15} />
              )}
              {t("Create link")}
            </button>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
