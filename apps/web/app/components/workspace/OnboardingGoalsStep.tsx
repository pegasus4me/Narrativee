import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { onboardingGoals } from "@/lib/onboarding-goals";
import { useLanguage } from "../providers/language-context";

export default function OnboardingGoalsStep({
  value,
  onChange,
  onContinue,
  disabled,
}: {
  value: string[];
  onChange: (goals: string[]) => void;
  onContinue: () => void;
  disabled: boolean;
}) {
  const { t } = useLanguage();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled && value.length) onContinue();
      }}
    >
      <fieldset disabled={disabled} className="grid gap-3 sm:grid-cols-2">
        <legend className="sr-only">
          {t("What do you want to achieve with Narrativee?")}
        </legend>
        {onboardingGoals.map((goal) => {
          const selected = value.includes(goal);
          return (
            <label key={goal} className="relative cursor-pointer">
              <input
                type="checkbox"
                name="goals"
                value={goal}
                checked={selected}
                onChange={() =>
                  onChange(
                    selected
                      ? value.filter((item) => item !== goal)
                      : [...value, goal],
                  )
                }
                className="peer sr-only"
              />
              <span className="flex min-h-24 items-center gap-4 rounded-xl border border-border p-5 text-sm font-medium transition-colors hover:border-foreground/40 peer-checked:border-tertiary peer-checked:bg-tertiary/5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring peer-disabled:cursor-wait peer-disabled:opacity-50">
                <span
                  aria-hidden="true"
                  className={`flex size-5 shrink-0 items-center justify-center rounded-md border ${selected ? "border-tertiary bg-tertiary text-white" : "border-border"}`}
                >
                  {selected && <Check size={14} />}
                </span>
                {t(goal)}
              </span>
            </label>
          );
        })}
      </fieldset>
      <Button
        type="submit"
        size="lg"
        disabled={disabled || !value.length}
        className="mx-auto mt-8 flex w-full max-w-sm"
      >
        {t("Continue")} <ArrowRight size={17} aria-hidden="true" />
      </Button>
    </form>
  );
}
