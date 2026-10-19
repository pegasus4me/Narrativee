"use client";

import { useState, type FormEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { FolderPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { createStudioCampaign } from "@/lib/api/studio";
import { useLanguage } from "../providers/language-context";

export default function NewCampaignDialog({
  brandId,
  open,
  onOpenChange,
}: {
  brandId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !title.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const campaign = await createStudioCampaign(brandId, title.trim());
      window.dispatchEvent(new Event("studio-campaigns-changed"));
      onOpenChange(false);
      setTitle("");
      router.push(`/workspace/campaigns/${campaign.id}`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("Could not create the campaign"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!busy) {
          setError(null);
          onOpenChange(next);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1200] bg-black/30 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[1201] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-white p-6 text-ink shadow-overlay">
          <FolderPlus size={24} className="mb-4 text-ink-2" />
          <Dialog.Title className="text-lg font-semibold">
            {t("New Campaign")}
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-ink-3">
            {t("Keep related projects together in a campaign folder.")}
          </Dialog.Description>
          <Dialog.Close
            disabled={busy}
            aria-label={t("Close")}
            className="absolute right-4 top-4 rounded p-1 text-ink-3 hover:bg-hover-2"
          >
            <X size={18} />
          </Dialog.Close>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="campaign-name"
                className="mb-2 block text-sm font-medium"
              >
                {t("Campaign name")}
              </label>
              <input
                id="campaign-name"
                autoFocus
                required
                maxLength={100}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t("e.g. Summer launch")}
                disabled={busy}
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ink/20"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
            <Button
              type="submit"
              disabled={busy || !title.trim()}
              className="w-full"
            >
              {t(busy ? "Creating…" : "Create campaign")}
            </Button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
