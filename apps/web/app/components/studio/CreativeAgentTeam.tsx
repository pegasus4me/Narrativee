"use client";

import { LoaderCircle, Moon } from "lucide-react";
import { useLanguage } from "../providers/language-context";
import ResearchTimer from "./ResearchTimer";

export default function CreativeAgentTeam({
  activeAgent,
  startedAt,
}: {
  activeAgent: "sage" | "pixel" | null;
  startedAt?: number;
}) {
  const { t } = useLanguage();
  const agents = [
    {
      id: "sage",
      name: "Atlas",
      role: "Your creative strategist",
      avatar: "/agents/sage-strategist.svg",
      status:
        activeAgent === "sage"
          ? "Working"
          : activeAgent === "pixel"
            ? "Waiting for Milo"
            : "Ready",
    },
    {
      id: "pixel",
      name: "Milo",
      role: "Your creative specialist",
      avatar:
        activeAgent === "pixel"
          ? "/agents/pixel-creative.svg"
          : "/agents/pixel-sleeping.svg",
      status: activeAgent === "pixel" ? "Working" : "Sleeping",
    },
  ];
  return (
    <div
      className="grid gap-3 sm:grid-cols-2"
      aria-label={t("Your creative team")}
    >
      {agents.map((agent) => {
        const working = activeAgent === agent.id;
        const sleeping = agent.status === "Sleeping";
        return (
          <div key={agent.id} className="flex items-center gap-3">
            <div className="relative shrink-0">
              <img
                src={agent.avatar}
                alt=""
                width={48}
                height={48}
                className={`size-12 ${sleeping ? "opacity-70" : ""}`}
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold">{agent.name}</h2>
              <p className="text-xs text-muted-foreground">{t(agent.role)}</p>
              <p
                role="status"
                aria-label={`${agent.name}: ${t(agent.status)}`}
                className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                {!working && !sleeping && (
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full ${agent.status === "Ready" ? "bg-emerald-500" : "bg-amber-500"}`}
                  />
                )}
                {working && (
                  <LoaderCircle
                    size={12}
                    className="animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                )}
                {working && startedAt !== undefined && (
                  <ResearchTimer key={startedAt} startedAt={startedAt} />
                )}
                {sleeping && <Moon size={12} aria-hidden="true" />}
                {t(agent.status)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
