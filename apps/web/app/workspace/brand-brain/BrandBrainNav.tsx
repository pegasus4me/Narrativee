"use client";

import { BounceSidebar } from "@/components/motion/bounce-sidebar";
import { useLanguage } from "@/app/components/providers/language-context";

/** The Brand Brain views, in menu order. */
export const BRAND_BRAIN_VIEWS = [
  { id: "kit", title: "Brand kit" },
  { id: "context", title: "Audience" },
  { id: "products", title: "Products" },
  { id: "competitors", title: "Competitors" },
  { id: "inspiration", title: "References" },
  { id: "feedback", title: "Feedback" },
] as const;

export type BrandBrainViewId = (typeof BRAND_BRAIN_VIEWS)[number]["id"];

const isViewId = (id: string): id is BrandBrainViewId =>
  BRAND_BRAIN_VIEWS.some((view) => view.id === id);

/**
 * The Brand Brain menu. On wide screens the bouncing sidebar; on phones a
 * scrolling row of buttons, since the sidebar only runs vertically.
 */
export function BrandBrainNav({
  selected,
  onSelect,
}: {
  selected: BrandBrainViewId;
  onSelect: (view: BrandBrainViewId) => void;
}): React.ReactNode {
  const { t } = useLanguage();
  const label = t("Brand Brain views");
  return (
    <>
      <BounceSidebar
        ariaLabel={label}
        className="hidden md:block md:self-start"
        indicatorClassName="bg-tertiary"
        items={BRAND_BRAIN_VIEWS.map((view) => ({
          id: view.id,
          label: t(view.title),
        }))}
        value={selected}
        onValueChange={(id) => isViewId(id) && onSelect(id)}
      />
      <nav aria-label={label} className="flex gap-1 overflow-x-auto md:hidden">
        {BRAND_BRAIN_VIEWS.map((view) => (
          <button
            key={view.id}
            type="button"
            aria-current={selected === view.id ? "page" : undefined}
            onClick={() => onSelect(view.id)}
            className={`h-10 shrink-0 rounded-lg px-3 text-left text-sm transition-colors ${selected === view.id ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"}`}
          >
            {t(view.title)}
          </button>
        ))}
      </nav>
    </>
  );
}
