"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  getBusinessContext,
  saveBusinessContext,
  suggestAudienceSegments,
  type BusinessContext,
} from "@/lib/api/brand-brain";
import { Button } from "@/components/ui/button";
import { useLanguage } from "../providers/language-context";
import CustomerCategorySelect from "./CustomerCategorySelect";
import TargetSegmentsInput from "./TargetSegmentsInput";
import AgeRangeSelect from "./AgeRangeSelect";
import { addTargetSegment } from "@/lib/target-segments";
import {
  joinOnboardingExpectations,
  splitOnboardingExpectations,
} from "@/lib/onboarding-goals";
import OnboardingGoalsStep from "./OnboardingGoalsStep";

export default function BrandBusinessContext({
  brandId,
  submitLabel = "Save context",
  submitDisabled = false,
  onSaved,
  onboardingStep,
  onContinue,
  canSuggestAudience = false,
}: {
  brandId: string;
  submitLabel?: string;
  submitDisabled?: boolean;
  onSaved?: () => Promise<void>;
  onboardingStep?: "goals" | "audience";
  onContinue?: () => void;
  /** Onboarding only: the website scan is done, so customer groups can be suggested. */
  canSuggestAudience?: boolean;
}) {
  const { t } = useLanguage();
  const [context, setContext] = useState<BusinessContext>({
    customerCategory: "",
    ageRange: "All ages",
    customerProfile: "",
    expectations: "",
  });
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [segmentDraft, setSegmentDraft] = useState("");
  const [goals, setGoals] = useState<string[]>([]);
  const [audienceSuggestions, setAudienceSuggestions] = useState<string[]>([]);
  const onboarding = onboardingStep !== undefined;
  const expectations = onboarding
    ? joinOnboardingExpectations(goals, context.expectations)
    : context.expectations;
  const customerProfile = addTargetSegment(
    context.customerProfile,
    segmentDraft,
  );

  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    setError(null);
    setSaved(false);
    setSegmentDraft("");
    void getBusinessContext(brandId)
      .then((value) => {
        if (cancelled) return;
        if (onboarding) {
          const { goals: savedGoals, details } = splitOnboardingExpectations(
            value.expectations,
          );
          setGoals(savedGoals);
          setContext({ ...value, expectations: details });
        } else setContext(value);
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled)
          setError("Could not load your customer profile and expectations.");
      });
    return () => {
      cancelled = true;
    };
  }, [brandId, revision, onboarding]);

  useEffect(() => {
    if (!canSuggestAudience) return;
    let cancelled = false;
    // Suggestions are optional; the step works the same without them.
    void suggestAudienceSegments(brandId)
      .then(({ segments }) => {
        if (!cancelled) setAudienceSuggestions(segments);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [brandId, canSuggestAudience]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (
      !loaded ||
      busy ||
      submitDisabled ||
      !context.customerCategory?.trim() ||
      !customerProfile ||
      customerProfile.length > 4000 ||
      !expectations.trim() ||
      expectations.length > 4000 ||
      (onboarding && !goals.length)
    )
      return;
    setBusy(true);
    setSaved(false);
    setError(null);
    try {
      const savedContext = await saveBusinessContext(brandId, {
        ...context,
        customerProfile,
        expectations,
      });
      setContext(
        onboarding
          ? {
              ...savedContext,
              expectations: splitOnboardingExpectations(
                savedContext.expectations,
              ).details,
            }
          : savedContext,
      );
      setSegmentDraft("");
      await onSaved?.();
      setSaved(true);
    } catch {
      setError(
        "Could not save your context. Your answers are still here; please retry.",
      );
    } finally {
      setBusy(false);
    }
  }

  const loadState = (
    <>
      {!loaded && !error && (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          {t("Loading customer context…")}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {t(error)}
        </p>
      )}
      {!loaded && error && (
        <Button
          type="button"
          className="mt-4"
          onClick={() => setRevision((value) => value + 1)}
        >
          {t("Retry")}
        </Button>
      )}
    </>
  );

  if (onboardingStep === "goals") {
    return (
      <>
        <OnboardingGoalsStep
          value={goals}
          onChange={(next) => {
            setGoals(next);
            setSaved(false);
          }}
          onContinue={() => onContinue?.()}
          disabled={!loaded || busy}
        />
        {loadState}
      </>
    );
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      {/* Onboarding already titles this step in the page heading. */}
      {!onboarding && (
        <div>
          <h2 className="text-lg font-medium">
            {t("Customers & expectations")}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {t(
              "Saved in Brand Brain so your agents understand who you serve and what you want to achieve. You can update this anytime.",
            )}
          </p>
        </div>
      )}
      <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
        <CustomerCategorySelect
          value={context.customerCategory ?? ""}
          disabled={!loaded || busy}
          onChange={(customerCategory) => {
            setContext({ ...context, customerCategory });
            setSaved(false);
          }}
        />
        <AgeRangeSelect
          value={context.ageRange ?? "All ages"}
          disabled={!loaded || busy}
          onChange={(ageRange) => {
            setContext({ ...context, ageRange });
            setSaved(false);
          }}
        />
      </div>
      <TargetSegmentsInput
        customerCategory={context.customerCategory}
        suggestions={audienceSuggestions}
        value={context.customerProfile}
        draft={segmentDraft}
        disabled={!loaded || busy}
        onChange={(customerProfile) => {
          setContext({ ...context, customerProfile });
          setSaved(false);
        }}
        onDraftChange={(draft) => {
          setSegmentDraft(draft);
          setSaved(false);
        }}
      />
      <label className="block text-sm font-medium">
        {t(
          onboarding
            ? "Anything else your designer should know? (optional)"
            : "Expectations",
        )}
        <span
          id={`${brandId}-expectations-help`}
          className="mt-1 block text-sm font-normal text-muted-foreground"
        >
          {t(
            "What do you want Narrativee to help you achieve? Share your goals, the messages that matter and what a good result looks like.",
          )}
        </span>
        <textarea
          aria-label={t(
            onboarding ? "Additional goals and notes" : "Expectations",
          )}
          aria-describedby={`${brandId}-expectations-help`}
          required={!onboarding}
          maxLength={
            onboarding ? Math.max(0, 4000 - goals.join("\n").length - 2) : 4000
          }
          rows={4}
          value={context.expectations}
          disabled={!loaded || busy}
          onChange={(event) => {
            setContext({ ...context, expectations: event.target.value });
            setSaved(false);
          }}
          placeholder={t(
            "e.g. Create clear, reassuring ads that show how our short workouts fit into everyday life. Avoid guilt and unrealistic promises.",
          )}
          className="mt-2 w-full resize-y rounded-xl border border-border bg-background px-3 py-2 text-sm font-normal outline-none focus:border-foreground disabled:opacity-50 dark:border-transparent dark:bg-[#1e1f23] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-zinc-600"
        />
      </label>
      {loadState}
      {(loaded || !error) && (
        <div
          className={
            onboarding
              ? "sticky bottom-0 z-10 -mx-6 bg-gradient-to-t from-background from-70% to-transparent px-6 pb-6 pt-10"
              : undefined
          }
        >
          <Button
            type="submit"
            size={onboarding ? "lg" : undefined}
            className={onboarding ? "mx-auto flex w-full max-w-sm" : undefined}
            disabled={
              !loaded ||
              busy ||
              submitDisabled ||
              !context.customerCategory?.trim() ||
              !customerProfile ||
              customerProfile.length > 4000 ||
              !expectations.trim() ||
              expectations.length > 4000 ||
              (onboarding && !goals.length)
            }
          >
            {t(busy ? "Saving…" : submitLabel)}
          </Button>
        </div>
      )}
      {saved && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("Context saved in Brand Brain.")}
        </p>
      )}
    </form>
  );
}
