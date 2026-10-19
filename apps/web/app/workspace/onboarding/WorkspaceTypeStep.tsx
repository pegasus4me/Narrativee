import { ArrowRight, Building2, Check, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/app/components/providers/language-context";
import type { WorkspaceType } from "@/lib/api/onboarding";

const options = [
  {
    value: "small_business",
    title: "A brand or business",
    description: "I create content and ads for my own business.",
    icon: Store,
  },
  {
    value: "agency",
    title: "An agency or freelancer",
    description: "I create content and ads for my clients.",
    icon: Building2,
  },
] as const;

export default function WorkspaceTypeStep({
  value,
  onChange,
  onContinue,
}: {
  value: WorkspaceType | null;
  onChange: (value: WorkspaceType) => void;
  onContinue: () => void;
}) {
  const { t } = useLanguage();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (value) onContinue();
      }}
    >
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">
          {t("What best describes your work?")}
        </legend>
        {options.map(({ value: option, title, description, icon: Icon }) => (
          <label key={option} className="relative cursor-pointer">
            <input
              type="radio"
              name="workspace-type"
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="peer sr-only"
              required
            />
            <span className="flex min-h-44 flex-col rounded-xl border border-border p-6 transition-colors hover:border-foreground/40 peer-checked:border-tertiary peer-checked:bg-tertiary/5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring sm:min-h-52">
              <Icon aria-hidden="true" size={24} className="mb-7" />
              <span className="mt-auto text-base font-medium">{t(title)}</span>
              <span className="mt-2 text-sm leading-6 text-muted-foreground">
                {t(description)}
              </span>
            </span>
            {value === option && (
              <Check
                aria-hidden="true"
                size={18}
                className="absolute right-5 top-5 text-tertiary"
              />
            )}
          </label>
        ))}
      </fieldset>
      <Button
        type="submit"
        size="lg"
        disabled={!value}
        className="mx-auto mt-8 flex w-full max-w-sm"
      >
        {t("Continue")} <ArrowRight size={17} aria-hidden="true" />
      </Button>
    </form>
  );
}
