"use client";

import { useState } from "react";
import Image from "next/image";
import { Sparkle, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import PlanButton from "../components/billing/PlanButton";
import { useQuery } from "@tanstack/react-query";
import { billingRequest, type PlanCatalog } from "@/lib/api/billing";
import { pricingPlans, PLAN_CREDITS } from "./pricingData";
import { useLanguage } from "../components/providers/language-context";

export default function PricingPlans() {
  const { t } = useLanguage();
  const [yearly, setYearly] = useState(true);
  const { data: catalog } = useQuery({
    queryKey: ["billing-plans"],
    queryFn: () => billingRequest<PlanCatalog>("/billing/plans"),
    staleTime: 60000,
  });

  return (
    <section aria-label={t("Narrativee plans")}>
      <div className="mb-8 flex items-center justify-center gap-3 sm:mb-16">
        <div
          className="flex items-center gap-[3px] rounded-full border border-[#f0f0f0] bg-neutral-50 p-1"
          aria-label="Billing period"
        >
          <button
            type="button"
            aria-pressed={!yearly}
            onClick={() => setYearly(false)}
            className={`flex min-h-9 cursor-pointer items-center rounded-full px-4 text-sm font-medium transition-colors ${
              !yearly
                ? "bg-[#262626] text-white shadow-xs"
                : "text-[#525252] hover:text-[#171717]"
            }`}
          >
            {t("Pay monthly")}
          </button>
          <button
            type="button"
            aria-pressed={yearly}
            onClick={() => setYearly(true)}
            className={`flex min-h-9 cursor-pointer items-center rounded-full px-4 text-sm font-medium transition-colors ${
              yearly
                ? "bg-[#262626] text-white shadow-xs"
                : "text-[#525252] hover:text-[#171717]"
            }`}
          >
            {t("Pay yearly")}
          </button>
        </div>
        <span className="text-sm font-semibold text-tertiary">
          {t("Save 20%")}
        </span>
      </div>

      <div className="mx-auto grid max-w-lg grid-cols-1 items-stretch gap-6 lg:max-w-6xl lg:grid-cols-3 lg:gap-5">
        {pricingPlans.map((fallback) => {
          const planKey = fallback.key;
          const item = catalog?.plans[planKey];
          const isSoldOnCall = planKey === "growth";
          const plan = {
            ...fallback,
            monthlyPrice: item
              ? item.monthly === null
                ? null
                : item.monthly / 100
              : fallback.monthlyPrice,
            yearlyPrice: item
              ? item.yearly === null
                ? null
                : item.yearly / 100
              : fallback.yearlyPrice,
          };
          const credits = PLAN_CREDITS[planKey] ?? item?.credits;
          const isFeatured = planKey === "pro";
          const isYearlyPrice = yearly && plan.yearlyPrice !== null;
          return (
            <article
              className={`relative flex flex-col rounded-[20px] ${
                isFeatured
                  ? "bg-[linear-gradient(160deg,#c4b5fd,#ff78e4,#fde68a)] p-[3px] shadow-lg"
                  : "border border-[#ebebeb] bg-white"
              }`}
              key={plan.name}
              aria-labelledby={`plan-${planKey}`}
            >
              <div className="flex flex-1 flex-col rounded-[17px] bg-white">
                <div className="p-6 pb-5">
                  <h2
                    id={`plan-${planKey}`}
                    className="m-0 text-[22px] font-semibold tracking-tight text-black"
                  >
                    {t(plan.name)}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-[#b0168f]">
                    {t(plan.adSpend)}
                  </p>
                  <p className="mt-3 min-h-10 text-sm leading-relaxed text-[#525252]">
                    {t(plan.description)}
                  </p>

                  <div className="mt-6" aria-live="polite">
                    <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-2">
                      <span className="text-[40px] font-semibold leading-none tracking-tight tabular-nums text-black">
                        {plan.monthlyPrice === null
                          ? t("Let’s talk")
                          : `$${isYearlyPrice ? Math.round((plan.yearlyPrice ?? 0) / 12) : plan.monthlyPrice}`}
                      </span>
                      {plan.monthlyPrice !== null && (
                        <span className="text-xs text-[#737373]">
                          / {t("month")}
                        </span>
                      )}
                      {isYearlyPrice && (
                        <span className="ml-2 self-center rounded-full bg-[#ffe6fa] px-2.5 py-1 text-xs font-medium text-[#b0168f]">
                          {t("Save 20%")}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 min-h-4 text-xs text-[#737373]">
                      {isYearlyPrice
                        ? `$${plan.yearlyPrice?.toLocaleString()} ${t("billed yearly")}`
                        : isSoldOnCall
                          ? t("Billed monthly")
                          : ""}
                    </p>
                  </div>

                  <div className="mt-5">
                    {plan.monthlyPrice === null || isSoldOnCall ? (
                      <Button
                        variant="outline"
                        size="lg"
                        asChild
                        className="w-full"
                      >
                        <a
                          href={`mailto:contact@narrativee.com?subject=Narrativee%20${isSoldOnCall ? "Growth" : "Custom"}%20plan`}
                        >
                          {t(isSoldOnCall ? "Book a call" : "Get in touch")}{" "}
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </a>
                      </Button>
                    ) : (
                      <PlanButton
                        className="w-full"
                        size="lg"
                        plan={planKey}
                        yearly={yearly}
                        variant={isFeatured ? "tertiary" : "outline"}
                      />
                    )}
                  </div>
                </div>

                <div className="border-t border-[#f0f0f0] p-6 pt-5">
                  <p className="m-0 text-xs font-medium text-[#737373]">
                    {t("What’s included")}
                  </p>
                  <ul className="m-0 mt-4 grid list-none gap-3 p-0">
                    {plan.features.map((copy) => (
                      <li
                        key={copy}
                        className="flex items-start gap-2.5 text-sm leading-snug text-[#262626]"
                      >
                        <Sparkle
                          size={14}
                          strokeWidth={2}
                          className="mt-[3px] shrink-0 fill-[#ff78e4] text-[#b0168f]"
                          aria-hidden="true"
                        />
                        {copy.endsWith("credits every month") &&
                        credits !== null &&
                        credits !== undefined ? (
                          <span className="inline-flex flex-wrap items-center gap-1">
                            <span>{credits.toLocaleString()}</span>
                            <Image
                              src="/credit-pink.png"
                              alt=""
                              width={14}
                              height={14}
                              className="size-3.5 shrink-0 object-contain"
                              unoptimized
                            />
                            <span>{t("credits")}</span>
                            <span>{t("every month")}</span>
                          </span>
                        ) : (
                          <span>{t(copy)}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
