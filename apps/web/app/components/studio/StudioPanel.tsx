"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { useLanguage } from "../providers/language-context";

/** The workspace column next to the sidebar; the panel covers it and nothing else. */
export const WORKSPACE_CONTENT_ID = "workspace-content";

/** Marks the panel's scrolling area, so content can scroll it without moving the page behind. */
export const PANEL_SCROLL_ATTRIBUTE = "data-panel-scroll";

/** "full" covers the workspace up to the sidebar; "side" is a column on the right that leaves the page in view. */
export type PanelWidth = "full" | "side";

const WIDTH_CLASSES: Record<PanelWidth, string> = {
  full: "inset-0",
  side: "inset-y-0 right-0 w-full border-l border-border md:w-[30rem]",
};

/**
 * A panel that slides in from the right over the workspace, its content above a footer prompt.
 * Studio uses it full width; the strategist conversation uses the side column. Escape or the close button dismisses it.
 */
export default function StudioPanel({
  isOpen,
  title,
  onClose,
  children,
  footer,
  eyebrow = "Studio",
  closeLabel = "Close Studio",
  width = "full",
}: {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
  eyebrow?: string;
  closeLabel?: string;
  width?: PanelWidth;
}): React.ReactNode {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const [host, setHost] = useState<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setHost(document.getElementById(WORKSPACE_CONTENT_ID));
  }, []);

  // The panel is still off-screen while it slides in; a plain focus would scroll the workspace sideways to reach it.
  useEffect(() => {
    if (isOpen) closeRef.current?.focus({ preventScroll: true });
  }, [isOpen, host]);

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
          // The side column leaves the page usable next to it.
          aria-modal={width === "full"}
          aria-label={t(eyebrow)}
          initial={{
            x: reduceMotion ? 0 : "100%",
            opacity: reduceMotion ? 0 : 1,
          }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: reduceMotion ? 0 : "100%", opacity: reduceMotion ? 0 : 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 36 }}
          className={`absolute z-40 flex flex-col bg-background text-foreground shadow-2xl ${WIDTH_CLASSES[width]}`}
        >
          <header className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 md:px-8">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{t(eyebrow)}</p>
              <h2 className="truncate text-base font-semibold">{title}</h2>
            </div>
            <button
              type="button"
              ref={closeRef}
              onClick={onClose}
              aria-label={t(closeLabel)}
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X size={18} />
            </button>
          </header>
          <div {...{ [PANEL_SCROLL_ATTRIBUTE]: "" }} className="min-h-0 flex-1 overflow-y-auto">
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
