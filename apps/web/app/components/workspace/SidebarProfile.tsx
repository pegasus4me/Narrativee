"use client";

import { useState } from "react";
import { ChevronUp, CreditCard, LogOut } from "lucide-react";
import {
  MorphPopover,
  MorphPopoverTrigger,
  MorphPopoverContent,
} from "@/components/motion/popover-morph";
import { authClient } from "@/lib/auth-client";
import { useUsage } from "../billing/UsageProvider";
import { useLanguage } from "../providers/language-context";

type ProfileUser = {
  name?: string | null;
  email: string;
  image?: string | null;
};

export default function SidebarProfile({
  user,
  collapsed,
}: {
  user: ProfileUser;
  collapsed: boolean;
}) {
  const { language, setLanguage, t } = useLanguage();
  const { openUpgrade } = useUsage();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = user.name || t("Account");
  const avatar = (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-200 text-base font-semibold text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200 ${collapsed ? "size-9" : "size-11"}`}
    >
      {user.image ? (
        <img src={user.image} alt="" className="size-full object-cover" />
      ) : (
        (user.name?.[0] || user.email[0] || "U").toUpperCase()
      )}
    </span>
  );

  async function logOut() {
    if (loggingOut) return;
    setLoggingOut(true);
    setError(null);
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error(result.error.message);
      window.location.assign("/auth/signin");
    } catch {
      setError("Could not log out. Please try again.");
      setLoggingOut(false);
    }
  }

  return (
    <MorphPopover
      open={open}
      onOpenChange={setOpen}
      className={collapsed ? "mx-2 w-9" : "mx-2 w-[calc(100%_-_1rem)]"}
    >
      <MorphPopoverTrigger>
        <button
          type="button"
          aria-label={t("Open profile menu")}
          title={`${name} · ${user.email}`}
          className={`flex w-full items-center rounded-xl text-left transition-colors hover:bg-hover-2 focus-visible:outline-2 focus-visible:outline-ring ${collapsed ? "h-12 justify-center" : "min-h-[76px] gap-3 px-3 py-3"}`}
        >
          {avatar}
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-semibold leading-6 text-ink">
                  {name}
                </span>
                <span className="block truncate text-[13px] leading-5 text-ink-3">
                  {user.email}
                </span>
              </span>
              <ChevronUp
                size={16}
                aria-hidden="true"
                className="shrink-0 text-ink-3"
              />
            </>
          )}
        </button>
      </MorphPopoverTrigger>
      <MorphPopoverContent
        side="top"
        align="start"
        className="w-72 max-w-[calc(100vw_-_1rem)] p-3"
      >
        <div className="flex items-center gap-3 border-b border-border px-1 pb-3">
          {avatar}
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold">{name}</h2>
            <p className="break-all text-sm text-muted-foreground">
              {user.email}
            </p>
          </div>
        </div>
        <label className="mt-2 flex items-center justify-between gap-3 px-2 py-2 text-sm">
          {t("Language")}
          <select
            aria-label={t("Language")}
            value={language}
            onChange={(event) =>
              setLanguage(event.target.value === "fr" ? "fr" : "en")
            }
            className="rounded-md border border-border bg-background px-2 py-1 text-sm"
          >
            <option value="en">English</option>
            <option value="fr">Français</option>
          </select>
        </label>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            openUpgrade();
          }}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-left text-sm hover:bg-muted"
        >
          <CreditCard size={16} aria-hidden="true" />
          {t("Manage plan")}
        </button>
        <button
          type="button"
          disabled={loggingOut}
          onClick={() => void logOut()}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-left text-sm hover:bg-muted disabled:opacity-50"
        >
          <LogOut size={16} aria-hidden="true" />
          {t(loggingOut ? "Logging out…" : "Log out")}
        </button>
        {error && (
          <p role="alert" className="px-2 pt-2 text-sm text-destructive">
            {t(error)}
          </p>
        )}
      </MorphPopoverContent>
    </MorphPopover>
  );
}
