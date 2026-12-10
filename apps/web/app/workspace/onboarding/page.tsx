"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import {
  createBrand,
  listBrands,
  rememberBrand,
  campaignsPath,
} from "@/lib/api/brands";
import { getSiteAnalysis } from "@/lib/api/analysis";
import {
  getOnboardingProfile,
  saveOnboardingProfile,
  type WorkspaceType,
  type AgencySize,
} from "@/lib/api/onboarding";
import BrandBusinessContext from "@/app/components/workspace/BrandBusinessContext";
import { useLanguage } from "@/app/components/providers/language-context";

import OnboardingHeader from "./OnboardingHeader";
import WorkspaceTypeStep from "./WorkspaceTypeStep";
import WorkspaceDetailsStep from "./WorkspaceDetailsStep";
import OnboardingBrandStep from "./OnboardingBrandStep";
import OnboardingCompetitors from "./OnboardingCompetitors";
import OnboardingProducts from "./OnboardingProducts";
import OnboardingMetaStep from "./OnboardingMetaStep";
import OnboardingBrandStatus, {
  activeStatuses,
  type OnboardingBrand,
} from "./OnboardingBrandStatus";

const headings = [
  [
    "What best describes your work?",
    "Let’s shape Narrativee around the way you create.",
  ],
  [
    "Give your workspace a name",
    "A home for your brand, your team and your next ideas.",
  ],
  [
    "Let’s get to know your brand",
    "Add your business website or name. We’ll research its brand as soon as you continue.",
  ],
  [
    "Connect your Meta ad account",
    "We read your ad results to learn what works for your brand. Read-only, and you can skip it for now.",
  ],
  [
    "What do you want to achieve with Narrativee?",
    "Select one or more goals. We’ll use them to guide your designer.",
  ],
  [
    "Who are you creating for?",
    "Tell your designer about the people you want to reach.",
  ],
] as const;

export default function OnboardingPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const params = useSearchParams();
  const websiteParam = params.get("website") ?? "";
  const restartOnboarding = params.get("restart") === "true";
  const isAddingBrand = params.get("new") === "true";
  // Set when the Meta OAuth callback sends the user back here.
  const metaResult = params.get("meta");
  const [step, setStep] = useState(1);
  const [workspaceType, setWorkspaceType] = useState<WorkspaceType | null>(
    null,
  );
  const [agencySize, setAgencySize] = useState<AgencySize | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [workspaceName, setWorkspaceName] = useState("");
  const [items, setItems] = useState<OnboardingBrand[]>([]);
  const [hasWebsite, setHasWebsite] = useState(true);
  const [brandValue, setBrandValue] = useState(websiteParam);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [productsBusy, setProductsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    let mounted = true;
    void Promise.all([getOnboardingProfile(), listBrands()])
      .then(([{ profile }, brands]) => {
        if (!mounted) return;
        if (profile) {
          setWorkspaceName(profile.workspaceName);
          setWorkspaceType(profile.workspaceType);
          setAgencySize(profile.agencySize);
          if (profile.completedAt && !websiteParam && !restartOnboarding) {
            router.replace(
              brands[0] ? campaignsPath(brands[0].id) : "/workspace/campaigns",
            );
            return;
          }
          // Finished accounts reopen setup at the business step, not workspace type.
          setStep(
            metaResult && brands.length > 0
              ? 4
              : brands.length > 0 && !websiteParam && !restartOnboarding
                ? 5
                : 3,
          );
        }
        // Adding another brand starts from an empty brand step instead of the first brand.
        setItems((current) =>
          (isAddingBrand ? [] : brands.slice(0, 1)).map((brand) => {
            const existing = current.find(
              (item) =>
                item.brand.id === brand.id &&
                item.brand.analysisId === brand.analysisId,
            );
            return { ...existing, brand, analysis: existing?.analysis ?? null };
          }),
        );
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (!mounted) return;
        setError(
          cause instanceof Error ? cause.message : "Could not load onboarding",
        );
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [router, websiteParam, restartOnboarding, isAddingBrand, metaResult]);

  const analysisKey = items
    .map(({ brand }) => `${brand.id}:${brand.analysisId ?? ""}`)
    .join("|");

  useEffect(() => {
    if (!itemsRef.current.some(({ brand }) => brand.analysisId)) return;
    let mounted = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function refresh() {
      const next = await Promise.all(
        itemsRef.current.map(async (item) => {
          if (!item.brand.analysisId) return item;
          try {
            return {
              ...item,
              analysis: await getSiteAnalysis(item.brand.analysisId),
              scanError: false,
            };
          } catch {
            return { ...item, scanError: true };
          }
        }),
      );
      if (!mounted) return;
      setItems(next);
      if (
        next.some(
          ({ analysis }) => analysis && activeStatuses.has(analysis.status),
        )
      )
        timer = setTimeout(() => void refresh(), 1800);
    }
    void refresh();
    return () => {
      mounted = false;
      if (timer) clearTimeout(timer);
    };
  }, [analysisKey]);

  const scansRunning = useMemo(
    () =>
      items.some(
        ({ brand, analysis, scanError }) =>
          Boolean(brand.analysisId) &&
          ((!analysis && !scanError) ||
            Boolean(analysis && activeStatuses.has(analysis.status))),
      ),
    [items],
  );

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    if (
      saving ||
      !workspaceType ||
      !workspaceName.trim() ||
      (workspaceType === "agency" && !agencySize)
    )
      return;
    setSaving(true);
    setError(null);
    try {
      await saveOnboardingProfile({
        workspaceType,
        workspaceName: workspaceName.trim(),
        agencySize: workspaceType === "agency" ? agencySize : null,
      });
      setStep(3);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not save your workspace",
      );
    } finally {
      setSaving(false);
    }
  }

  async function addBrand(event: FormEvent) {
    event.preventDefault();
    if (saving || itemsRef.current.length || !brandValue.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const brand = await createBrand({
        ...(hasWebsite
          ? { url: brandValue.trim() }
          : { name: brandValue.trim() }),
        key: crypto.randomUUID(),
      });
      rememberBrand(brand);
      setItems((current) => [
        { brand, analysis: null },
        ...current.filter(({ brand: existing }) => existing.id !== brand.id),
      ]);
      setBrandValue("");
      window.history.replaceState(
        null,
        "",
        restartOnboarding
          ? "/workspace/onboarding?restart=true"
          : "/workspace/onboarding",
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not add this brand",
      );
    } finally {
      setSaving(false);
    }
  }

  async function enterStudio() {
    const first = items[0]?.brand;
    if (!first || !workspaceType || saving || scansRunning) return;
    setSaving(true);
    setError(null);
    try {
      await saveOnboardingProfile({
        workspaceType,
        workspaceName: workspaceName.trim(),
        agencySize: workspaceType === "agency" ? agencySize : null,
        complete: true,
      });
      window.sessionStorage.setItem("active_brand_id", first.id);
      window.location.replace(campaignsPath(first.id));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not finish onboarding",
      );
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!loading) headingRef.current?.focus({ preventScroll: true });
  }, [step, loading]);

  if (loading) {
    return (
      <main className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        <LoaderCircle aria-hidden="true" className="mr-2 size-4 animate-spin" />
        {t("Preparing your workspace…")}
      </main>
    );
  }

  const heading = headings[step - 1]!;
  const first = items[0];

  function goBack() {
    setError(null);
    setStep((current) => Math.max(1, current - 1));
  }

  return (
    <main className="min-h-svh bg-background pb-12 text-foreground">
      <OnboardingHeader step={step} />
      <section
        className="mx-auto w-full max-w-[708px] px-6 pt-8 sm:pt-14 lg:pt-20"
        aria-labelledby="onboarding-heading"
      >
        <div className="mb-9 text-center">
          <h1
            id="onboarding-heading"
            ref={headingRef}
            tabIndex={-1}
            className="text-balance text-3xl font-semibold tracking-tight outline-none sm:text-4xl"
          >
            {t(heading[0])}
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
            {t(heading[1])}
          </p>
        </div>

        {step === 1 && (
          <WorkspaceTypeStep
            value={workspaceType}
            onChange={setWorkspaceType}
            onContinue={() => {
              setError(null);
              setStep(2);
            }}
          />
        )}
        {step === 2 && workspaceType && (
          <WorkspaceDetailsStep
            workspaceType={workspaceType}
            workspaceName={workspaceName}
            agencySize={agencySize}
            onNameChange={setWorkspaceName}
            onSizeChange={setAgencySize}
            onSubmit={(event) => void saveProfile(event)}
            saving={saving}
          />
        )}
        {step === 3 && (
          <div className="space-y-8">
            {first && <OnboardingBrandStatus {...first} />}
            {first && (
              <OnboardingProducts
                brandId={first.brand.id}
                website={first.brand.url}
                onBusyChange={setProductsBusy}
              />
            )}
            {first?.analysis && (
              <OnboardingCompetitors
                brandId={first.brand.id}
                scanning={activeStatuses.has(first.analysis.status)}
              />
            )}
            <OnboardingBrandStep
              hasBrand={Boolean(first)}
              hasWebsite={hasWebsite}
              value={brandValue}
              saving={saving || productsBusy}
              onWebsiteChange={setHasWebsite}
              onValueChange={setBrandValue}
              onSubmit={(event) => void addBrand(event)}
              onContinue={() => {
                setError(null);
                setStep(4);
              }}
            />
          </div>
        )}
        {step === 4 && first && (
          <OnboardingMetaStep
            brandId={first.brand.id}
            result={metaResult}
            onContinue={() => {
              setError(null);
              setStep(5);
            }}
          />
        )}
        {first && (
          <div hidden={step < 5}>
            {scansRunning && (
              <details className="mb-8 rounded-xl  p-4">
                <summary className="cursor-pointer text-sm text-muted-foreground">
                  {t(
                    "Your brand research is running. You can fill in your answers while we work.",
                  )}
                </summary>
                <div className="mt-4">
                  <OnboardingBrandStatus {...first} />
                </div>
              </details>
            )}
            <BrandBusinessContext
              key={first.brand.id}
              brandId={first.brand.id}
              onboardingStep={step === 5 ? "goals" : "audience"}
              canSuggestAudience={step >= 5 && !scansRunning}
              onContinue={() => {
                setError(null);
                setStep(6);
              }}
              submitLabel={
                saving
                  ? "Preparing Studio…"
                  : scansRunning
                    ? "Research in progress…"
                    : "Access Studio"
              }
              submitDisabled={scansRunning || saving || !workspaceType}
              onSaved={enterStudio}
            />
          </div>
        )}
        {error && (
          <p role="alert" className="mt-5 text-center text-sm text-destructive">
            {t(error)}
          </p>
        )}
        {step > 1 && (
          <div className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={goBack}
              disabled={saving || productsBusy}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
            >
              <ArrowLeft size={15} aria-hidden="true" /> {t("Back")}
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
