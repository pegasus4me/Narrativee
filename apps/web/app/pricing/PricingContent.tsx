"use client";

import { ArrowUpRight } from "lucide-react";
import Header from "../components/commons/Header";
import { LandingFooter } from "../components/landing";
import { useLanguage } from "../components/providers/language-context";
import PricingComparison from "./PricingComparison";
import PricingPlans from "./PricingPlans";
import { trialDays } from "./pricingData";
import styles from "./pricing.module.css";

export default function PricingContent() {
  const { t } = useLanguage();
  const trialMessage = t(
    "We’re in beta. New accounts get $20 in credits and a free 30-minute strategist call during a {days}-day free trial, cancel anytime.",
  ).replace("{days}", String(trialDays));

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <section className={styles.hero} aria-labelledby="pricing-title">
          <h1 className="text-6xl">{t("Good creative. Simple pricing.")}</h1>
          <p>
            {t("A little spark for your brand. A plan for wherever it goes.")}
          </p>
        </section>
        <PricingPlans />
        <PricingComparison />
        <div className={styles.note}>
          <span className={styles.betaDot} aria-hidden="true" />
          <a href="mailto:contact@narrativee.com">
            {t("Have a question?")}{" "}
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
