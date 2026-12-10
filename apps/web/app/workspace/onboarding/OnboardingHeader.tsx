import { useState } from "react";
import { Check, ChevronRight, Globe, LogOut } from "lucide-react";
import BrandLogo from "@/app/components/commons/BrandLogo";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/app/components/providers/language-context";

const steps = [
  "Your work",
  "Workspace",
  "Your brand",
  "Ad account",
  "Your goals",
  "Your audience",
];

export default function OnboardingHeader({ step }: { step: number }) {
  const { language, setLanguage, t } = useLanguage();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function logOut() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    const result = await authClient.signOut().catch(() => null);
    if (result && !result.error) {
      window.location.assign("/auth/signin");
      return;
    }
    setIsLoggingOut(false);
  }

  return (
    <header className="grid items-center gap-8 px-6 py-6 sm:px-10 lg:grid-cols-[1fr_auto_1fr] lg:py-8">
      <div className="flex items-center justify-between lg:contents">
        <BrandLogo compact wordmarkImage />
        <div className="flex items-center gap-2 lg:col-start-3 lg:row-start-1 lg:justify-self-end">
          <label className="relative flex items-center text-xs text-muted-foreground">
            <span className="sr-only">{t("Language")}</span>
            <Globe
              aria-hidden="true"
              className="pointer-events-none absolute left-2 size-4"
            />
            <select
              aria-label={t("Language")}
              value={language}
              onChange={(event) =>
                setLanguage(event.target.value === "fr" ? "fr" : "en")
              }
              className="h-8 rounded-full border-0 bg-background pl-7 pr-2 text-foreground"
            >
              <option value="en">EN</option>
              <option value="fr">FR</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => void logOut()}
            disabled={isLoggingOut}
            aria-label={t("Log out")}
            title={t("Log out")}
            className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <LogOut aria-hidden="true" size={16} />
          </button>
        </div>
      </div>
      <nav
        aria-label={t("Onboarding progress")}
        className="lg:col-start-2 lg:row-start-1"
      >
        <ol className="flex items-center justify-center gap-2 sm:gap-5">
          {steps.map((label, index) => {
            const current = index + 1 === step;
            const completed = index + 1 < step;
            return (
              <li
                key={label}
                aria-current={current ? "step" : undefined}
                aria-label={`${index + 1}. ${t(label)}${completed ? ` · ${t("Completed")}` : ""}`}
                className="flex items-center gap-2 text-sm sm:gap-5"
              >
                {index > 0 && (
                  <ChevronRight
                    aria-hidden="true"
                    size={14}
                    className="text-muted-foreground/60"
                  />
                )}
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-medium sm:size-8 ${completed ? "text-emerald-600" : current ? "bg-tertiary text-background" : "text-muted-foreground"}`}
                  >
                    {completed ? <Check size={18} /> : index + 1}
                  </span>
                  {current && (
                    <span className="hidden font-medium sm:inline">
                      {t(label)}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-center text-xs text-muted-foreground sm:hidden">
          {t(steps[step - 1]!)}
        </p>
      </nav>
    </header>
  );
}
