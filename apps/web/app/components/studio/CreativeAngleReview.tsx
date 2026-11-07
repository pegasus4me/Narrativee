"use client";
import { useState } from "react";
import { useLanguage } from "../providers/language-context";
import type { CreativeAngle } from "@/lib/api/harness";
import type { CampaignOutput } from "@/lib/studio-outputs";
import StudioOutputSelect from "./StudioOutputSelect";
import type { AngleCreativeStatus } from "./useAngleCreatives";

export default function CreativeAngleReview({
  angle,
  saved,
  disabled,
  onDecide,
  creativeStatus,
  generateDisabled,
  outputs,
  onOutputsChange,
  onGenerate,
}: {
  angle: CreativeAngle;
  saved?: { decision: "approved" | "rejected"; feedback: string };
  disabled: boolean;
  onDecide: (decision: "approved" | "rejected", feedback: string) => void;
  creativeStatus?: AngleCreativeStatus;
  generateDisabled: boolean;
  /** The formats every angle is generated in; each extra format costs more credits. */
  outputs: CampaignOutput[];
  onOutputsChange: (outputs: CampaignOutput[]) => void;
  onGenerate: () => void;
}) {
  const { t } = useLanguage();
  const [feedback, setFeedback] = useState(saved?.feedback ?? "");
  return (
    <article className="space-y-3 rounded-xl border border-border p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold">{angle.title}</h3>
        {saved && (
          <span className="rounded-full bg-muted px-2 py-1 text-xs">
            {t(saved.decision === "approved" ? "Selected" : "Rejected")}
          </span>
        )}
      </div>
      <p className="text-sm font-medium">{angle.hook}</p>
      <p className="line-clamp-3 text-sm text-muted-foreground">
        {angle.visualDirection}
      </p>
      <details className="group text-sm">
        <summary className="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground">
          {t("Angle details")}
        </summary>
        <div className="mt-3 space-y-3">
          <dl className="space-y-2">
            {[
              ["Audience", angle.audience],
              ["Customer problem", angle.problem],
              ["Message", angle.message],
              ["Visual direction", angle.visualDirection],
              ["Why this angle", angle.rationale],
              ["Hypothesis to test", angle.hypothesis],
            ].map(([label, text]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{t(label!)}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <ul className="space-y-1 text-xs">
            {angle.sourceUrls.map((url) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all underline underline-offset-2"
                >
                  {url}
                </a>
              </li>
            ))}
          </ul>
          <label
            className="block text-xs text-muted-foreground"
            htmlFor={`feedback-${angle.id}`}
          >
            {t("Your feedback (optional)")}
          </label>
          <textarea
            id={`feedback-${angle.id}`}
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            maxLength={1000}
            rows={2}
            className="w-full rounded-lg border border-border bg-background p-2 text-sm"
          />
        </div>
      </details>
      <div className="flex gap-2">
        <button
          disabled={disabled}
          onClick={() => onDecide("approved", feedback)}
          className="rounded-lg bg-foreground px-3 py-2 text-sm text-background disabled:opacity-40"
        >
          {t("Select angle")}
        </button>
        <button
          disabled={disabled}
          onClick={() => onDecide("rejected", feedback)}
          className="rounded-lg border border-border px-3 py-2 text-sm disabled:opacity-40"
        >
          {t("Reject")}
        </button>
      </div>
      {saved?.decision === "approved" && (
        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-xs text-muted-foreground">
            {t("Formats generated for each selected angle")}
          </p>
          <StudioOutputSelect
            outputs={outputs}
            onChange={onOutputsChange}
            disabled={generateDisabled}
          />
          <button
            disabled={generateDisabled}
            onClick={onGenerate}
            className="rounded-lg bg-foreground px-3 py-2 text-sm text-background disabled:opacity-40"
          >
            {creativeStatus?.state === "running"
              ? `${t("Generating creatives…")} ${creativeStatus.variant}/${creativeStatus.total}`
              : creativeStatus?.state === "queued"
                ? t("Queued, starts after the current creatives")
                : t("Generate creatives")}
          </button>
          {creativeStatus?.state === "done" && (
            <p role="status" className="text-xs text-muted-foreground">
              {t("Creatives ready in your library")} ·{" "}
              {creativeStatus.generated}/{creativeStatus.total} {t("variants")}
            </p>
          )}
          {creativeStatus?.state === "done" &&
            !!creativeStatus.basedOn.length && (
              <p className="text-xs text-muted-foreground">
                {t("Based on")}: {creativeStatus.basedOn.join(", ")}
              </p>
            )}
          {creativeStatus?.state === "done" && creativeStatus.lastError && (
            <p role="alert" className="text-xs text-red-600">
              {t(creativeStatus.lastError)}
            </p>
          )}
          {creativeStatus?.state === "error" && (
            <p role="alert" className="text-xs text-red-600">
              {t(creativeStatus.message)}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
