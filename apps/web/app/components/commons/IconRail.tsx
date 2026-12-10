"use client";

import type { ReactNode } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import SidebarProfile from "../workspace/SidebarProfile";
import BrandLogo from "./BrandLogo";

export interface RailItem {
  key: string;
  label: string;
  icon: ReactNode;
}

interface RailUser {
  name?: string | null;
  email: string;
  image?: string | null;
}

interface IconRailProps {
  items: readonly RailItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  isPanelOpen: boolean;
  onTogglePanel: () => void;
  togglePanelLabel: string;
  user?: RailUser;
}

const RAIL_BUTTON_CLASS =
  "flex size-10 items-center justify-center rounded-lg transition-colors hover:bg-hover-2 focus-visible:outline-2 focus-visible:outline-ring";

/** Narrow icon-only column: logo, primary navigation and the account menu. */
export default function IconRail({
  items,
  activeKey,
  onSelect,
  isPanelOpen,
  onTogglePanel,
  togglePanelLabel,
  user,
}: IconRailProps): ReactNode {
  return (
    <nav
      aria-label="Primary"
      className="flex h-full w-14 shrink-0 flex-col items-center gap-1 pb-3 pt-4"
    >
      <div className="mb-2 flex h-10 items-center justify-center">
        <BrandLogo compact wordmarkImage iconOnly />
      </div>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          title={item.label}
          aria-label={item.label}
          aria-current={activeKey === item.key ? "page" : undefined}
          onClick={() => onSelect(item.key)}
          className={`${RAIL_BUTTON_CLASS} ${activeKey === item.key ? "bg-hover-2 text-ink" : "text-ink-3 hover:text-ink"}`}
        >
          {item.icon}
        </button>
      ))}
      <div className="mt-auto flex flex-col items-center gap-1">
        <button
          type="button"
          title={togglePanelLabel}
          aria-label={togglePanelLabel}
          aria-expanded={isPanelOpen}
          onClick={onTogglePanel}
          className={`${RAIL_BUTTON_CLASS} text-ink-3 hover:text-ink`}
        >
          {isPanelOpen ? (
            <PanelLeftClose size={18} />
          ) : (
            <PanelLeftOpen size={18} />
          )}
        </button>
        {user && <SidebarProfile user={user} collapsed />}
      </div>
    </nav>
  );
}
