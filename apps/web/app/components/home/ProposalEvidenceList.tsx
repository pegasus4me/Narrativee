"use client";

import type { StrategistProposal } from "@/lib/api/strategist";
import { useLanguage } from "../providers/language-context";
import SourceLogo from "./SourceLogo";

/** The monitoring findings a test rests on, each linking to its source. */
export default function ProposalEvidenceList({
  evidence,
}: {
  evidence: StrategistProposal["evidence"];
}): React.ReactNode {
  const { t } = useLanguage();
  if (!evidence.length) return null;
  return (
    <ul
      aria-label={t("Based on")}
      className="m-0 flex list-none flex-col gap-1.5 p-0"
    >
      {evidence.map((finding) => (
        <li key={finding.eventId}>
          <a
            href={finding.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <SourceLogo source={finding.source} />
            <span className="min-w-0 truncate">{finding.label}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
