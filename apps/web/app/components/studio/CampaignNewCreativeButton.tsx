"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Plus } from "lucide-react";
import { toast } from "sonner";
import { createStudioProject } from "@/lib/api/studio";
import { useLanguage } from "@/app/components/providers/language-context";

export default function CampaignNewCreativeButton({
  brandId,
  campaignId,
}: {
  brandId: string;
  campaignId: string;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);

  async function createCreative() {
    if (busy) return;
    setBusy(true);
    try {
      const creative = await createStudioProject(
        brandId,
        campaignId,
        t("New creative"),
      );
      window.dispatchEvent(new Event("studio-campaigns-changed"));
      router.push(
        `/workspace/campaigns/${campaignId}/creatives/${creative.id}`,
      );
    } catch {
      toast.error(t("Could not create the creative"));
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      aria-label={t("New creative")}
      disabled={busy}
      onClick={() => void createCreative()}
      className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-xs font-medium text-ink-3 hover:bg-hover-2 hover:text-ink disabled:opacity-50"
    >
      {busy ? (
        <LoaderCircle size={14} className="animate-spin" />
      ) : (
        <Plus size={14} />
      )}
      {t(busy ? "Creating creative…" : "New creative")}
    </button>
  );
}
