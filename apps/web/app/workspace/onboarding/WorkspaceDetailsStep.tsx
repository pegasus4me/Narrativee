import type { FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/app/components/providers/language-context";
import type { AgencySize, WorkspaceType } from "@/lib/api/onboarding";

export default function WorkspaceDetailsStep({
  workspaceType,
  workspaceName,
  agencySize,
  onNameChange,
  onSizeChange,
  onSubmit,
  saving,
}: {
  workspaceType: WorkspaceType;
  workspaceName: string;
  agencySize: AgencySize | null;
  onNameChange: (value: string) => void;
  onSizeChange: (value: AgencySize) => void;
  onSubmit: (event: FormEvent) => void;
  saving: boolean;
}) {
  const { t } = useLanguage();
  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-md space-y-6">
      <label className="block text-sm font-medium">
        {t(workspaceType === "agency" ? "Agency name" : "Business name")}
        <input
          required
          maxLength={120}
          value={workspaceName}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder={t(
            workspaceType === "agency"
              ? "e.g. North Studio"
              : "e.g. Liquid Death",
          )}
          disabled={saving}
          className="mt-2 h-12 w-full rounded-xl border border-border bg-background px-4 text-sm font-normal outline-none focus:border-foreground disabled:opacity-50 dark:border-transparent dark:bg-[#1e1f23] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-zinc-600"
        />
      </label>
      {workspaceType === "agency" && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">
            {t("How many people are on your team?")}
          </legend>
          <div className="grid grid-cols-4 gap-2">
            {(["1-5", "6-10", "11-25", "26+"] as const).map((size) => (
              <label key={size} className="cursor-pointer">
                <input
                  type="radio"
                  name="agency-size"
                  value={size}
                  checked={agencySize === size}
                  onChange={() => onSizeChange(size)}
                  disabled={saving}
                  required
                  className="peer sr-only"
                />
                <span className="flex h-12 items-center justify-center rounded-xl border border-border text-sm peer-checked:border-tertiary peer-checked:bg-tertiary/5 peer-focus-visible:outline-2 peer-focus-visible:outline-ring">
                  {size}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <Button
        type="submit"
        size="lg"
        disabled={
          saving ||
          !workspaceName.trim() ||
          (workspaceType === "agency" && !agencySize)
        }
        className="!mt-8 w-full"
      >
        {t(saving ? "Saving…" : "Continue")}{" "}
        <ArrowRight size={17} aria-hidden="true" />
      </Button>
    </form>
  );
}
