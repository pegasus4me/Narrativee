"use client";

import { useState, type FormEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { FolderPlus, Settings2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import CampaignContextFields from "./CampaignContextFields";
import CampaignDeliveryFields from "./CampaignDeliveryFields";
import type { CampaignContext } from "@/lib/api/studio";
import CampaignGoalPicker from "./CampaignGoalPicker";
import {
  createStudioCampaign,
  setCampaignGoal,
  type CampaignGoal,
  type StudioCampaign,
} from "@/lib/api/studio";
import { useLanguage } from "../providers/language-context";

export default function NewCampaignDialog({
  brandId,
  open,
  onOpenChange,
  campaign = null,
}: {
  brandId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign?: StudioCampaign | null;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [title, setTitle] = useState(campaign?.title ?? "");
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState<CampaignGoal | null>(campaign?.goal ?? null);
  const [context, setContext] = useState<CampaignContext>({
    format: "image",
    ...(campaign?.context ?? {}),
    platforms: campaign?.context.platforms?.slice(0, 1),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      busy ||
      !title.trim() ||
      (!campaign && !context.platforms?.length) ||
      !context.format
    )
      return;
    if (step === 1) {
      setStep(2);
      return;
    }
    if (!goal) return;
    setBusy(true);
    setError(null);
    try {
      const savedCampaign = campaign
        ? await setCampaignGoal(campaign.id, goal, context, title.trim())
        : await createStudioCampaign(brandId, title.trim(), goal, context);
      window.dispatchEvent(new Event("studio-campaigns-changed"));
      onOpenChange(false);
      setTitle("");
      setGoal(null);
      setContext({ format: "image" });
      setStep(1);
      if (!campaign) router.push(`/workspace/campaigns/${savedCampaign.id}`);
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
          if (!next) {
            setStep(1);
            setTitle("");
            setGoal(null);
            setContext({ format: "image" });
          }
          onOpenChange(next);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1200] bg-black/30 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[1201] w-[calc(100%-2rem)] max-w-lg max-h-[85dvh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-white p-6 text-ink shadow-overlay dark:border-transparent dark:bg-[#0a0a0b]">
          {campaign ? (
            <Settings2 size={24} className="mb-4 text-ink-2" />
          ) : (
            <FolderPlus size={24} className="mb-4 text-ink-2" />
          )}
          <Dialog.Title className="text-lg font-semibold">
            {t(campaign ? "Campaign settings" : "New Campaign")}
          </Dialog.Title>
          <Dialog.Close
            disabled={busy}
            aria-label={t("Close")}
            className="absolute right-4 top-4 rounded p-1 text-ink-3 hover:bg-hover-2"
          >
            <X size={18} />
          </Dialog.Close>
          <form onSubmit={submit} className="mt-5 space-y-4">
            {step === 1 ? (
              <div className="space-y-4">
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
                    className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ink/20 dark:border-transparent dark:bg-[#1e1f23] dark:text-white dark:placeholder:text-zinc-500 dark:focus:ring-white/15"
                  />
                </div>
                <CampaignDeliveryFields
                  value={context}
                  onChange={setContext}
                  disabled={busy}
                />
              </div>
            ) : (
              <>
                <CampaignGoalPicker
                  value={goal}
                  onChange={setGoal}
                  disabled={busy}
                />
                <CampaignContextFields
                  value={context}
                  onChange={setContext}
                  disabled={busy}
                />
              </>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
            {step === 2 && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setStep(1)}
                className="w-full"
              >
                {t("Back")}
              </Button>
            )}
            <Button
              type="submit"
              disabled={
                busy ||
                !title.trim() ||
                (!campaign && !context.platforms?.length) ||
                !context.format ||
                (step === 2 && !goal)
              }
              className="w-full"
            >
              {t(
                busy
                  ? "Creating…"
                  : step === 1
                    ? "Continue"
                    : campaign
                      ? "Save campaign settings"
                      : "Create campaign",
              )}
            </Button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
