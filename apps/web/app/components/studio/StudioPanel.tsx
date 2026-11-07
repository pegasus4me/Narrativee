"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { useLanguage } from "../providers/language-context";

/** The workspace column next to the sidebar; the panel covers it and nothing else. */
export const WORKSPACE_CONTENT_ID = "workspace-content";

/**
 * Studio as a panel that slides in from the right and covers the workspace up to the sidebar,
 * the run's live feed above the prompt. Escape or the close button dismisses it.
 */
export default function StudioPanel({
  isOpen,
  title,
  onClose,
  children,
  footer,
}: {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
}): React.ReactNode {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const [host, setHost] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setHost(document.getElementById(WORKSPACE_CONTENT_ID));
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen, onClose]);

  if (!host) return null;
  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.section
          role="dialog"
          aria-modal="true"
          aria-label={t("Studio")}
          initial={{
            x: reduceMotion ? 0 : "100%",
            opacity: reduceMotion ? 0 : 1,
          }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: reduceMotion ? 0 : "100%", opacity: reduceMotion ? 0 : 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 36 }}
          className="absolute inset-0 z-40 flex flex-col bg-background text-foreground shadow-2xl"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3 md:px-8">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{t("Studio")}</p>
              <h2 className="truncate text-base font-semibold">{title}</h2>
            </div>
            <button
              type="button"
              autoFocus
              onClick={onClose}
              aria-label={t("Close Studio")}
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X size={18} />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-3xl px-4 py-6 md:px-8">
              {children}
            </div>
          </div>
          <div className="shrink-0 px-4 py-3 md:px-8">
            <div className="mx-auto w-full max-w-3xl">{footer}</div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>,
    host,
  );
}
