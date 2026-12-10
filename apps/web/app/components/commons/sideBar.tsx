"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import BrandNavigation from "../workspace/BrandNavigation";
import { useBrands } from "../workspace/BrandProvider";
import IconRail from "./IconRail";
import NewCampaignDialog from "../studio/NewCampaignDialog";
import CampaignFolders from "../studio/CampaignFolders";
import {
  X as IconCrossSmall,
  Clock,
  Plus,
  Home as IconHome,
  Search as IconMagnifyingGlass,
  Brain,
  Shapes,
  Blocks,
  Shield,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import GlideMenu from "@/components/primitives/GlideMenu";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "../providers/language-context";

/* ─────────────────────────────────────────────────────────
 * SIDEBAR NAV
 * Shared by the design-system preview and the harness shell:
 * compact workspace switcher, primary navigation, searchable
 * chat history, and a collapse that preserves icon alignment.
 * ───────────────────────────────────────────────────────── */

type NavItem = {
  key: string;
  label: string;
  icon: ReactNode;
  count?: string;
};

// Ads is hidden from the sidebar for now; /workspace/ads still opens by URL.
const NAV_ITEMS: NavItem[] = [
  { key: "campaigns", label: "Home", icon: <IconHome size={18} /> },
  { key: "studio", label: "Studio", icon: <Shapes size={18} /> },
  { key: "brand-brain", label: "Brand brain", icon: <Brain size={18} /> },
  { key: "integrations", label: "Connections", icon: <Blocks size={18} /> },
];

export type SidebarRecent = {
  id: string;
  label: string;
  prompt?: string;
};

type SidebarNavProps = {
  activeTitle?: string | null;
  className?: string;
  fill?: boolean;
  onPick?: (id: string, label: string, prompt?: string) => void;
  /** controlled primary-nav selection (e.g. "home" | "invite") */
  activeNav?: string;
  onNavigate?: (key: string) => void;
  recents?: SidebarRecent[];
  variant?: string;
};

const SIDEBAR_MOTION = {
  expandedWidth: 264,
  collapsedWidth: 0,
  duration: 280,
  copyDuration: 180,
  copyOffset: 8,
  easing: "cubic-bezier(0.16, 1, 0.3, 1)",
};

/* ─────────────────────────────────────────────────────────
 * CHAT SEARCH STORYBOARD
 *
 *   0ms   search is triggered; Chats label begins fading
 *   0ms   field grows right → left from the search control
 * 180ms   field fills the row; cursor is focused and ready
 * ───────────────────────────────────────────────────────── */
const CHAT_SEARCH_MOTION = {
  duration: 180,
  closedWidth: 28,
  easing: "cubic-bezier(0.16, 1, 0.3, 1)",
};

function GlideGroup({ children }: { children: ReactNode }) {
  return (
    <GlideMenu
      rowSelector="[data-row]"
      highlightClassName="sidebar-glide-highlight rounded-[7px] bg-hover-2"
      className="group/glide flex flex-col gap-1"
    >
      {children}
    </GlideMenu>
  );
}

export default function SidebarNav({
  activeTitle,
  className = "",
  fill = false,
  onPick,
  activeNav,
  onNavigate,
  recents,
}: SidebarNavProps) {
  const router = useRouter();
  const { active: activeBrand } = useBrands();
  const { t } = useLanguage();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [campaignDialogOpen, setCampaignDialogOpen] = useState(false);
  const [creationError, setCreationError] = useState<string | null>(null);
  const [internalNav, setInternalNav] = useState(
    pathname.startsWith("/workspace/campaigns")
      ? "campaigns"
      : pathname.startsWith("/workspace/studio")
        ? "studio"
        : pathname.startsWith("/workspace/ads")
          ? "ads"
          : pathname.startsWith("/workspace/brand-brain")
            ? "brand-brain"
            : pathname.startsWith("/workspace/integrations")
              ? "integrations"
              : "chats",
  );
  useEffect(() => {
    setInternalNav(
      pathname.startsWith("/workspace/campaigns")
        ? "campaigns"
        : pathname.startsWith("/workspace/studio")
          ? "studio"
          : pathname.startsWith("/workspace/ads")
            ? "ads"
            : pathname.startsWith("/workspace/brand-brain")
              ? "brand-brain"
              : pathname.startsWith("/workspace/integrations")
                ? "integrations"
                : "chats",
    );
  }, [pathname]);
  const currentNav = activeNav ?? internalNav;
  const selectNav = (key: string) => {
    setInternalNav(key);
    onNavigate?.(key);
    if (key === "campaigns") router.push("/workspace/campaigns");
    if (key === "studio") router.push("/workspace/studio");
    if (key === "ads") router.push("/workspace/ads");
    if (key === "brand-brain") router.push("/workspace/brand-brain");
    if (key === "integrations") router.push("/workspace/integrations");
    if (key === "admin") router.push("/admin");
  };

  function newCampaign() {
    if (!activeBrand?.id) {
      setCreationError("Add a brand to narrativee before starting a campaign");
      return;
    }
    setCreationError(null);
    setCampaignDialogOpen(true);
  }
  const [demoActiveTitle, setDemoActiveTitle] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const { data: session } = authClient.useSession();
  const isAdmin =
    session?.user.emailVerified &&
    session.user.email.trim().toLowerCase() === "touilsafoan@gmail.com";
  const navItems: NavItem[] = isAdmin
    ? [
        ...NAV_ITEMS,
        { key: "admin", label: "Admin", icon: <Shield size={18} /> },
      ]
    : NAV_ITEMS;

  const allRecents = recents ?? [];

  const selectedTitle =
    activeTitle === undefined ? demoActiveTitle : activeTitle;
  const visibleRecents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allRecents;
    return allRecents?.filter((item) => item.label.toLowerCase().includes(q));
  }, [allRecents, query]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const toggleSidebar = () => {
    setCollapsed((value) => !value);
    setSearchOpen(false);
    setQuery("");
  };

  return (
    <aside
      data-sidebar-collapsed={collapsed ? "true" : "false"}
      aria-label="Workspace navigation"
      className={`relative flex shrink-0 ${fill ? "h-full" : "h-[600px]"} ${className}`}
    >
      <IconRail
        items={navItems}
        activeKey={currentNav}
        onSelect={selectNav}
        isPanelOpen={!collapsed}
        onTogglePanel={toggleSidebar}
        togglePanelLabel={t(collapsed ? "Expand sidebar" : "Collapse sidebar")}
        user={session?.user}
      />
      <div
        inert={collapsed}
        className="my-2 shrink-0 overflow-hidden rounded-l-2xl border-y border-l border-line bg-background transition-[width,border-color]"
        style={
          {
            width: collapsed
              ? SIDEBAR_MOTION.collapsedWidth
              : SIDEBAR_MOTION.expandedWidth,
            borderColor: collapsed ? "transparent" : undefined,
            transitionDuration: `${SIDEBAR_MOTION.duration}ms`,
            transitionTimingFunction: SIDEBAR_MOTION.easing,
            "--sidebar-copy-duration": `${SIDEBAR_MOTION.copyDuration}ms`,
            "--sidebar-copy-offset": `${SIDEBAR_MOTION.copyOffset}px`,
            "--sidebar-easing": SIDEBAR_MOTION.easing,
          } as CSSProperties
        }
      >
        <div
          className="flex min-h-0 shrink-0 flex-col h-full py-4"
          style={{ width: SIDEBAR_MOTION.expandedWidth }}
        >
          <div className="mb-3 flex h-8 shrink-0 items-center px-5">
            <h2 className="m-0 text-[15px] font-medium text-ink">
              {t("Campaigns")}
            </h2>
          </div>

          <button
            type="button"
            onClick={newCampaign}
            className="mx-3 mb-3 flex h-10 shrink-0 items-center gap-2.5 rounded-lg bg-hover-2 px-3 text-[14px] font-medium text-ink transition-colors hover:bg-line focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Plus size={16} />
            {t("New Campaign")}
          </button>

          {creationError && (
            <p
              role="alert"
              className="sidebar-copy mx-4 mt-2 text-xs leading-4 text-red-600 dark:text-red-400"
            >
              {creationError}
            </p>
          )}
          <div
            inert={collapsed}
            className="mt-3 min-h-0 flex-1 overflow-y-auto"
          >
            <div className="sidebar-copy relative mx-2 mb-1 h-8">
              <div
                aria-hidden={searchOpen}
                className={`absolute inset-0 flex items-center gap-2.5 px-4 text-[13.5px] font-medium text-ink-3 transition-[opacity,transform] ${searchOpen ? "pointer-events-none -translate-x-1 opacity-0" : "translate-x-0 opacity-100"}`}
                style={{
                  transitionDuration: `${CHAT_SEARCH_MOTION.duration}ms`,
                  transitionTimingFunction: CHAT_SEARCH_MOTION.easing,
                }}
              >
                <Clock size={15} />
                <span>{t("Recent")}</span>
              </div>

              <button
                type="button"
                aria-label={t("Search campaigns")}
                aria-expanded={searchOpen}
                onClick={() => setSearchOpen(true)}
                className={`absolute right-0 top-0 z-10 flex size-8 items-center justify-center rounded-[8px] text-ink-3 transition-[opacity,background-color,color,transform] hover:bg-hover-2 hover:text-ink active:scale-[0.96] ${searchOpen ? "pointer-events-none opacity-0" : "opacity-100"}`}
                style={{
                  transitionDuration: `${CHAT_SEARCH_MOTION.duration}ms`,
                }}
              >
                <IconMagnifyingGlass size={16} />
              </button>

              <div
                className={`absolute right-0 top-0 z-20 flex h-8 items-center overflow-hidden rounded-[8px] bg-field text-ink-3 shadow-hairline transition-[width,opacity] focus-within:text-ink-2 ${searchOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"}`}
                style={{
                  width: searchOpen ? "100%" : CHAT_SEARCH_MOTION.closedWidth,
                  transitionDuration: `${CHAT_SEARCH_MOTION.duration}ms`,
                  transitionTimingFunction: CHAT_SEARCH_MOTION.easing,
                }}
              >
                <span className="ml-2 flex shrink-0 items-center justify-center">
                  <IconMagnifyingGlass size={15} />
                </span>
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setSearchOpen(false);
                      setQuery("");
                    }
                  }}
                  placeholder={t("Search campaigns")}
                  aria-label={t("Search campaigns and projects")}
                  className="ml-1.5 min-w-0 flex-1 bg-transparent text-[14px] font-medium text-ink outline-none placeholder:text-ink-3"
                />
                <button
                  type="button"
                  aria-label={t("Close search")}
                  onClick={() => {
                    setSearchOpen(false);
                    setQuery("");
                  }}
                  className="flex size-8 shrink-0 items-center justify-center rounded-[8px] text-ink-3 transition-[background-color,color,transform] duration-150 hover:bg-hover-2 hover:text-ink active:scale-[0.96]"
                >
                  <IconCrossSmall size={16} />
                </button>
              </div>
            </div>

            {recents ? (
              <GlideGroup>
                {visibleRecents?.map((item) => {
                  const isActive =
                    item.label === selectedTitle ||
                    pathname === `/workspace/studio/${item.id}`;
                  return (
                    <button
                      key={item.id}
                      data-row
                      type="button"
                      title={item.label}
                      onClick={() => {
                        setInternalNav("studio");
                        if (activeTitle === undefined)
                          setDemoActiveTitle(item.label);
                        if (onPick) {
                          onPick(item.id, item.label, item.prompt);
                        } else {
                          router.push(`/workspace/studio/${item.id}`);
                        }
                      }}
                      className={`sidebar-row relative z-10 mx-2 flex h-10 items-center rounded-[8px] px-4 text-left transition-[width,background-color,color,transform] duration-150 active:scale-[0.98] ${
                        isActive
                          ? "bg-hover-2 group-hover/glide:bg-transparent"
                          : ""
                      }`}
                    >
                      <span
                        className={`sidebar-copy min-w-0 flex-1 truncate text-[15px] font-medium ${isActive ? "text-ink" : "text-ink-2"}`}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
                {query && visibleRecents?.length === 0 && (
                  <div className="sidebar-copy mx-2 px-4 py-2 text-[13.5px] text-ink-3">
                    {t("No chats found")}
                  </div>
                )}
              </GlideGroup>
            ) : activeBrand?.id ? (
              <CampaignFolders
                key={activeBrand.id}
                brandId={activeBrand.id}
                query={query}
              />
            ) : null}
          </div>
          <div inert={collapsed} className="mt-auto shrink-0 pt-2">
            <BrandNavigation collapsed={collapsed} />
          </div>
        </div>
      </div>
      {activeBrand?.id && (
        <NewCampaignDialog
          key={activeBrand.id}
          brandId={activeBrand.id}
          open={campaignDialogOpen}
          onOpenChange={setCampaignDialogOpen}
        />
      )}
    </aside>
  );
}
