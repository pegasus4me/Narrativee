"use client";

import { useState } from "react";
import { PromptInput } from "@/components/agents/prompt-input";
import { useLanguage } from "../providers/language-context";
import { useStartCampaignFromBrief } from "./use-start-campaign-from-brief";

/** Home prompt bar: the brand briefs its strategist in plain words to start a campaign. */
export default function HomePromptBar({
  brandId,
}: {
  brandId: string;
}): React.ReactNode {
  const { t } = useLanguage();
  const [brief, setBrief] = useState("");
  const { isStarting, error, start } = useStartCampaignFromBrief(brandId);

  return (
    <section
      aria-label={t("Brief your strategist")}
      className="mx-auto flex min-h-[50vh] w-full max-w-2xl flex-col justify-center"
    >
      <PromptInput
        value={brief}
        onValueChange={setBrief}
        onSubmit={start}
        loading={isStarting}
        minRows={1}
        placeholder={t("What campaign should your strategist start?")}
        aria-label={t("Campaign brief")}
        // One row: the button sits beside the text; zero vertical padding because the textarea height is set to the bare line height.
        // The send button keeps its full colour while empty; it still can't send.
        className="flex items-center gap-1 [&>div:last-child]:mt-0 [&_textarea]:py-0 [&_button:disabled]:opacity-100 [&>div:last-child>button:last-child]:bg-[#FF00C8] [&>div:last-child>button:last-child]:text-white"
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {t(error)} {t("Your brief is still here.")}
        </p>
      )}
    </section>
  );
}
