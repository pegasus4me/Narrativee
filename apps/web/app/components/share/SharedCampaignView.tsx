"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/app/components/providers/language-context";
import MetaAdPreview from "@/app/components/studio/MetaAdPreview";
import { campaignGoals } from "@/lib/api/studio";
import {
  getSharedCampaign,
  sharedImageUrl,
  type SharedCampaign,
} from "@/lib/api/share";
import { splitCreativeName } from "@/lib/creative-name";

type LoadState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error" }
  | { status: "ready"; campaign: SharedCampaign };

/** Read-only page for a campaign opened from its share link; no account needed. */
export default function SharedCampaignView({ token }: { token: string }) {
  const { t } = useLanguage();
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    getSharedCampaign(token, controller.signal)
      .then((campaign) =>
        setState(campaign ? { status: "ready", campaign } : { status: "missing" }),
      )
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "error" });
      });
    return () => controller.abort();
  }, [token]);

  if (state.status === "loading")
    return (
      <p role="status" className="p-10 text-sm text-muted-foreground">
        {t("Loading campaign…")}
      </p>
    );
  if (state.status !== "ready")
    return (
      <main className="mx-auto max-w-md p-10 text-center">
        <h1 className="text-lg font-semibold">
          {t(
            state.status === "missing"
              ? "This link is not available"
              : "Could not open the campaign",
          )}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t(
            state.status === "missing"
              ? "The owner may have turned off sharing for this campaign."
              : "Try again in a moment.",
          )}
        </p>
      </main>
    );

  const { campaign } = state;
  const goal = campaignGoals.find((option) => option.id === campaign.goal);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-10 p-6 md:p-10">
      <header className="space-y-1">
        <p className="text-xs text-muted-foreground">
          {campaign.brandName} · {t("Shared campaign")}
          {goal && ` · ${t(goal.label)}`}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          {campaign.title}
        </h1>
      </header>

      {campaign.projects.map((project) => {
        const creatives = campaign.creatives.filter(
          (creative) => creative.projectId === project.id,
        );
        if (!creatives.length && !project.research) return null;
        return (
          <section
            key={project.id}
            aria-label={project.title ?? t("Untitled")}
            className="space-y-5"
          >
            <h2 className="text-lg font-semibold">
              {project.title ?? t("Untitled")}
            </h2>
            {creatives.length > 0 && (
              <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {creatives.map((creative) => {
                  const { title } = splitCreativeName(creative.name);
                  const image = (
                    <img
                      src={sharedImageUrl(token, creative.assetId)}
                      alt={title}
                      style={{
                        aspectRatio: `${creative.width} / ${creative.height}`,
                      }}
                      className="block w-full bg-muted object-cover"
                    />
                  );
                  return (
                    <figure
                      key={creative.id}
                      className="overflow-hidden rounded-xl border border-border bg-background"
                    >
                      {creative.adCopy ? (
                        <MetaAdPreview
                          adCopy={creative.adCopy}
                          brandName={campaign.brandName}
                          image={image}
                        />
                      ) : (
                        image
                      )}
                      <figcaption className="truncate border-t border-border px-3 py-2 text-xs text-muted-foreground">
                        {title}
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
            )}
            {project.research && (
              <div className="space-y-3 rounded-xl border border-border p-5">
                <h3 className="text-sm font-semibold">{t("Research")}</h3>
                <p className="text-sm text-muted-foreground">
                  {project.research.summary}
                </p>
                <ul className="grid gap-3 md:grid-cols-2">
                  {project.research.angles.map((angle) => (
                    <li
                      key={angle.id}
                      className="space-y-1 rounded-lg bg-muted p-4 text-sm"
                    >
                      <p className="font-medium">{angle.title}</p>
                      <p>“{angle.hook}”</p>
                      <p className="text-muted-foreground">
                        <span className="font-medium">{t("Audience")}:</span>{" "}
                        {angle.audience}
                      </p>
                      <p className="text-muted-foreground">
                        <span className="font-medium">{t("Why it works")}:</span>{" "}
                        {angle.rationale}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        );
      })}

      <footer className="mt-auto border-t border-border pt-6 text-xs text-muted-foreground">
        {t("Made with")}{" "}
        <Link href="/" className="font-medium text-foreground hover:underline">
          Narrativee
        </Link>
      </footer>
    </main>
  );
}
