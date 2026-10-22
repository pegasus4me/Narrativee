import type { LucideIcon } from "lucide-react";
import { Eye, Magnet, PackagePlus, TrendingUp } from "lucide-react";
import type { CampaignGoal } from "@/lib/api/studio";

/** One icon per campaign objective, shared wherever the objective is shown. */
export const GOAL_ICONS: Record<CampaignGoal, LucideIcon> = {
  sales: TrendingUp,
  launch: PackagePlus,
  leads: Magnet,
  awareness: Eye,
};
