import React from "react";
import type { AgentActivity } from "@/lib/api/studio";
import { studioAgents } from "./StudioAgentPanel";

export default function StudioReplyAuthor({
  agent,
}: {
  agent?: AgentActivity["agent"] | null;
}) {
  const author = studioAgents.find((item) => item.id === agent);
  if (!author) return null;

  return (
    <div className="mb-2 flex items-center gap-2 text-xs font-medium text-foreground">
      <span>{author.role}</span>
    </div>
  );
}
