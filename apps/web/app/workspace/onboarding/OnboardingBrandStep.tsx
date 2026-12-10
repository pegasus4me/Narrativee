import type { FormEvent } from "react";
import { ArrowRight, Globe, Shapes } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/app/components/providers/language-context";

export default function OnboardingBrandStep({
  hasBrand,
  hasWebsite,
  value,
  saving,
  onWebsiteChange,
  onValueChange,
  onSubmit,
  onContinue,
}: {
  hasBrand: boolean;
  hasWebsite: boolean;
  value: string;
  saving: boolean;
  onWebsiteChange: (value: boolean) => void;
  onValueChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  onContinue: () => void;
}) {
  const { t } = useLanguage();
  if (hasBrand)
    // Products and competitors make this step long: pin Continue so it never scrolls out of view.
    return (
      <div className="sticky bottom-0 z-10 -mx-6 bg-gradient-to-t from-background from-70% to-transparent px-6 pb-6 pt-10">
        <Button
          size="lg"
          onClick={onContinue}
          disabled={saving}
          className="mx-auto flex w-full max-w-sm"
        >
          {t("Continue")} <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </div>
    );
  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-md">
      <div className="mb-6 grid grid-cols-2 gap-3">
        {[
          { website: true, label: "I have a website", icon: Globe },
          { website: false, label: "No website yet", icon: Shapes },
        ].map(({ website, label, icon: Icon }) => (
          <button
            key={label}
            type="button"
            aria-pressed={hasWebsite === website}
            onClick={() => onWebsiteChange(website)}
            disabled={saving}
            className={`flex flex-col items-start gap-4 rounded-xl border p-4 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring ${hasWebsite === website ? "border-tertiary bg-tertiary/5" : "border-border hover:border-foreground/40"}`}
          >
            <Icon size={20} aria-hidden="true" />
            {t(label)}
          </button>
        ))}
      </div>
      <label className="block text-sm font-medium" htmlFor="onboarding-brand">
        {t(hasWebsite ? "Brand website" : "Brand name")}
      </label>
      <input
        id="onboarding-brand"
        required
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        placeholder={t(hasWebsite ? "brand.com" : "Brand name")}
        disabled={saving}
        className="mt-2 h-12 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none focus:border-foreground disabled:opacity-50 dark:border-transparent dark:bg-[#1e1f23] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-zinc-600"
      />
      <Button
        type="submit"
        size="lg"
        disabled={saving || !value.trim()}
        className="mt-8 w-full"
      >
        {t(saving ? "Adding your brand…" : "Continue")}{" "}
        <ArrowRight size={17} aria-hidden="true" />
      </Button>
    </form>
  );
}
