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
import BrandLogo from "./BrandLogo";
import SidebarProfile from "../workspace/SidebarProfile";
import NewCampaignDialog from "../studio/NewCampaignDialog";
import CampaignFolders from "../studio/CampaignFolders";
import {
  ChevronDown as IconChevronDownSmall,
  X as IconCrossSmall,
  FolderPlus,
  Home as IconHome,
  Search as IconMagnifyingGlass,
  PanelLeftClose as IconSidebarLeftArrow,
  PanelLeftOpen,
  Brain,
  Shapes,
  Blocks,
  Flower,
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
  { key: "spy", label: "Spy", icon: <Flower size={18} /> },
  { key: "integrations", label: "Integrations", icon: <Blocks size={18} /> },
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
  expandedWidth: 272,
  collapsedWidth: 52,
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

function RailButton({
  icon,
  label,
  active = false,
  count,
  onClick,
  disabled = false,
  title,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  count?: string;
  onClick?: () => void;
  disabled?: boolean;
  title?: string;
}) {
  const tone = active ? "text-ink" : "text-ink-2";
  return (
    <button
      data-row
      type="button"
      title={title ?? label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`sidebar-row relative z-10 mx-2 flex h-10 items-center rounded-[8px] px-4 text-left
        transition-[width,background-color,color,transform] duration-150 active:scale-[0.98] disabled:cursor-wait disabled:opacity-50
        ${active ? "bg-hover-2 group-hover/glide:bg-transparent" : ""}`}
    >
      <span
        className={`flex size-5 shrink-0 items-center justify-center ${tone}`}
      >
        {icon}
      </span>
      <span
        className={`sidebar-copy ml-2.5 min-w-0 flex-1 truncate text-[15px] font-medium ${tone}`}
      >
        {label}
      </span>
      {count && (
        <span className="sidebar-copy mr-2 shrink-0 text-[13px] font-medium tabular-nums text-ink-3">
          {count}
        </span>
      )}
    </button>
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
          : pathname.startsWith("/workspace/spy")
            ? "spy"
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
            : pathname.startsWith("/workspace/spy")
              ? "spy"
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
    if (key === "spy") router.push("/workspace/spy");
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
      className={`relative flex shrink-0 overflow-hidden bg-white dark:bg-background transition-[width] ${fill ? "h-full" : "h-[600px]"} ${className}`}
      style={
        {
          width: collapsed
            ? SIDEBAR_MOTION.collapsedWidth
            : SIDEBAR_MOTION.expandedWidth,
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
        <div
          className={`relative mb-2.5 flex shrink-0 items-start justify-between ${collapsed ? "h-[72px] px-3" : "h-8 px-6"}`}
        >
          <div className="flex h-8 items-center">
            <BrandLogo compact iconOnly={collapsed} />
          </div>
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={t(collapsed ? "Expand sidebar" : "Collapse sidebar")}
            title={t(collapsed ? "Expand sidebar" : "Collapse sidebar")}
            aria-expanded={!collapsed}
            className={`absolute flex size-8 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-hover-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-ring ${collapsed ? "left-2.5 top-10" : "right-3 top-0"}`}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <IconSidebarLeftArrow size={18} />
            )}
          </button>
        </div>

        <GlideGroup>
          <RailButton
            icon={<FolderPlus size={18} />}
            label={t("New Campaign")}
            onClick={newCampaign}
          />
          {navItems.map((item) => (
            <RailButton
              key={item.key}
              icon={item.icon}
              label={t(item.label)}
              count={item.count}
              active={currentNav === item.key}
              onClick={() => selectNav(item.key)}
            />
          ))}
        </GlideGroup>
        {creationError && (
          <p
            role="alert"
            className="sidebar-copy mx-4 mt-2 text-xs leading-4 text-red-600 dark:text-red-400"
          >
            {creationError}
          </p>
        )}
        <div inert={collapsed} className="mt-3 min-h-0 flex-1 overflow-y-auto">
          <div className="sidebar-copy relative mx-2 mb-1 h-8">
            <div
              aria-hidden={searchOpen}
              className={`absolute inset-0 flex items-center gap-2.5 px-4 text-[13.5px] font-medium text-ink-3 transition-[opacity,transform] ${searchOpen ? "pointer-events-none -translate-x-1 opacity-0" : "translate-x-0 opacity-100"}`}
              style={{
                transitionDuration: `${CHAT_SEARCH_MOTION.duration}ms`,
                transitionTimingFunction: CHAT_SEARCH_MOTION.easing,
              }}
            >
              <IconChevronDownSmall size={16} />
              <span>{t("Campaigns")}</span>
            </div>

            <button
              type="button"
              aria-label={t("Search campaigns")}
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen(true)}
              className={`absolute right-0 top-0 z-10 flex size-8 items-center justify-center rounded-[8px] text-ink-3 transition-[opacity,background-color,color,transform] hover:bg-hover-2 hover:text-ink active:scale-[0.96] ${searchOpen ? "pointer-events-none opacity-0" : "opacity-100"}`}
              style={{ transitionDuration: `${CHAT_SEARCH_MOTION.duration}ms` }}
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

        <div className="mt-auto flex shrink-0 flex-col gap-1.5 pt-2.5">
          <div inert={collapsed}>
            <BrandNavigation collapsed={collapsed} />
          </div>
          {session?.user && (
            <SidebarProfile user={session.user} collapsed={collapsed} />
          )}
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
