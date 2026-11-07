"use client";

import { useState } from "react";
import type { ResearchActivity, ResearchAgent } from "@/lib/research-run";
import { useLanguage } from "../../providers/language-context";
import { formatTimeAgo } from "./research-format";

const COLLAPSED_ITEMS = 6;
/** Each agent's avatar, shared by the activity views. */
export const AGENT_AVATARS: Readonly<Record<ResearchAgent, string>> = {
  Atlas: "/agents/sage-strategist.svg",
  Milo: "/agents/pixel-creative.svg",
};

/** What the agents did, newest first, in plain words. */
export default function ActivityFeed({
  items,
}: {
  items: readonly ResearchActivity[];
}): React.ReactNode {
  const { t, language } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(false);
  if (!items.length) return null;
  const now = Date.now();
  const visible = isExpanded ? items : items.slice(0, COLLAPSED_ITEMS);
  return (
    <section aria-labelledby="research-activity" className="space-y-3">
      <h2
        id="research-activity"
        className="flex items-center justify-between text-sm font-semibold"
      >
        {t("Research activity")}
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
          {items.length}
        </span>
      </h2>
      <ol className="m-0 list-none space-y-3 p-0">
        {visible.map((item, index) => (
          <li key={`${item.at}-${index}`} className="flex gap-2.5">
            <img
              src={AGENT_AVATARS[item.agent]}
              alt={item.agent}
              width={20}
              height={20}
              className="mt-0.5 size-5 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p
                className={`text-xs leading-5 ${item.isIssue ? "text-muted-foreground" : "text-foreground"}`}
              >
                {t(item.title)}
                {item.detail && (
                  <span className="line-clamp-2 text-muted-foreground">
                    {item.detail}
                  </span>
                )}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {item.agent} · {formatTimeAgo(item.at, now, language)}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {items.length > COLLAPSED_ITEMS && (
        <button
          type="button"
          onClick={() => setIsExpanded((current) => !current)}
          className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          {t(isExpanded ? "Show less" : "Show full activity log")}
        </button>
      )}
    </section>
  );
}
