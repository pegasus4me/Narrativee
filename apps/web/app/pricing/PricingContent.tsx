"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Header from "../components/commons/Header";
import { useLanguage } from "../components/providers/language-context";
import PricingPlans from "./PricingPlans";
import { trialDays } from "./pricingData";
import styles from "./pricing.module.css";

export default function PricingContent() {
  const { t } = useLanguage();
  const trialMessage = t(
    "We’re in beta. New accounts get 400 credits for a {days}-day free trial, cancel anytime.",
  ).replace("{days}", String(trialDays));

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <section className={styles.hero} aria-labelledby="pricing-title">
          <h1 id="pricing-title">{t("Good creative. Simple pricing.")}</h1>
          <p>
            {t("A little spark for your brand. A plan for wherever it goes.")}
          </p>
        </section>
        <PricingPlans />
        <div className={styles.note}>
          <span className={styles.betaDot} aria-hidden="true" />
          <p>{trialMessage}</p>
          <a href="mailto:contact@narrativee.com">
            {t("Have a question?")}{" "}
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <Link href="/" aria-label="Narrativee home">
              <Image
                src="/logo-dark.png"
                alt="Narrativee"
                width={160}
                height={31}
                className={styles.logo}
              />
            </Link>
            <p>{t("Designed to keep creating.")}</p>
            <span>© {new Date().getFullYear()} Narrativee</span>
          </div>
          <nav className={styles.footerLinks} aria-label={t("Product")}>
            <h2>{t("Product")}</h2>
            <Link href="/#features">{t("Explore Narrativee")}</Link>
            <Link href="/#solution">{t("Your brand designer")}</Link>
            <Link href="/pricing" aria-current="page">
              {t("Pricing")}
            </Link>
          </nav>
          <nav className={styles.footerLinks} aria-label={t("Get in touch")}>
            <h2>{t("Let’s talk")}</h2>
            <a href="mailto:contact@narrativee.com">{t("Contact us")}</a>
            <a href="mailto:contact@narrativee.com?subject=Narrativee%20Custom%20plan">
              {t("Custom plan")} <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
