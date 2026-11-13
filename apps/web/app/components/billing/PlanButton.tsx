"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authLink } from "@/lib/auth-destination";
import { billingRequest, navigateBilling, type Usage } from "@/lib/api/billing";
import {
  Button,
  type ButtonVariant,
  type ButtonSize,
} from "@/components/ui/button";
import { useLanguage } from "@/app/components/providers/language-context";
export default function PlanButton({
  plan,
  yearly,
  variant,
  size = "lg",
  className,
}: {
  plan: "starter" | "pro";
  yearly: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const { data: session } = authClient.useSession();
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function choose() {
    if (!session) {
      window.location.assign(
        authLink(
          "signup",
          `/workspace?plan=${plan}&interval=${yearly ? "yearly" : "monthly"}`,
        ),
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const usage = await billingRequest<Usage>("/usage");
      if (usage.plan === "trial")
        await navigateBilling("checkout", {
          plan,
          interval: yearly ? "yearly" : "monthly",
        });
      else if (usage.plan === "starter" && plan === "pro")
        await navigateBilling("upgrade");
      else await navigateBilling("portal");
    } catch (error) {
      setError(t(error instanceof Error ? error.message : "Please retry."));
      setBusy(false);
    }
  }
  return (
    <>
      <Button
        variant={variant ?? (plan === "starter" ? "tertiary" : "primary")}
        size={size}
        className={className}
        disabled={busy}
        onClick={choose}
      >
        {busy ? t("Opening billing…") : t("Start your 14 day trial")}{" "}
        <span aria-hidden="true">→</span>
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </>
  );
}
