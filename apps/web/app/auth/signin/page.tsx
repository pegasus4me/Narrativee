"use client";

import React, { useState } from "react";
import AuthShell from "../AuthShell";
import AuthDivider from "../AuthDivider";
import AuthLegal from "../AuthLegal";
import GoogleIcon from "../GoogleIcon";
import {
  AUTH_GOOGLE_BUTTON,
  AUTH_INPUT,
  AUTH_LABEL,
  AUTH_LINK,
  AUTH_PRIMARY_BUTTON,
} from "../auth-styles";
import { authClient } from "../../../lib/auth-client";
import {
  EyeOff as ViewOff,
  Eye as View,
  LoaderCircle as Loader,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { authDestination, authLink } from "@/lib/auth-destination";
import { useGTMTracking } from "../../hooks/useGTMTracking";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/app/components/providers/language-context";

export default function SignIn() {
  const { t } = useLanguage();
  const router = useRouter();
  const { trackEvent } = useGTMTracking();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordField, setShowPasswordField] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: new URL(authDestination(), window.location.origin).toString(),
      });
      if (res?.error) {
        console.error("Google sign-in error:", res.error);
        setError(res.error.message || "Failed to connect with Google");
        setIsLoading(false);
      }
    } catch (err: any) {
      console.error("Google sign-in exception:", err);
      const message =
        err?.message === "Failed to fetch"
          ? "Unable to reach the authentication server. Please verify the backend is running."
          : err?.message || "Failed to connect with Google.";
      setError(message);
      setIsLoading(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showPasswordField) {
      setShowPasswordField(true);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await authClient.signIn.email(
        {
          email,
          password,
        },
        {
          onSuccess: () => {
            trackEvent({ eventName: "login", eventData: { method: "email" } });
            router.push(authDestination());
          },
          onError: (ctx) => {
            setError(ctx.error.message);
            setIsLoading(false);
          },
        },
      );
    } catch (err: any) {
      setError(err.message || "Failed to sign in");
      setIsLoading(false);
    }
  };

  return (
    <AuthShell>
      <h1 className="sr-only">{t("Welcome to Narrativee!")}</h1>
      <form onSubmit={handleEmailSignIn} className="space-y-5">
        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-center text-sm text-red-400">
            {t(error)}
          </div>
        )}
        <div>
          <label htmlFor="email" className={AUTH_LABEL}>
            {t("Email")}
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("Enter your email address")}
            className={AUTH_INPUT}
          />
        </div>

        {showPasswordField && (
          <div className="animate-in fade-in slide-in-from-top-2">
            <label htmlFor="password" className={AUTH_LABEL}>
              {t("Password")}
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("Enter your password")}
                className={`${AUTH_INPUT} pr-11`}
              />
              <button
                type="button"
                aria-label={t(showPassword ? "Hide password" : "Show password")}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 mt-1 -translate-y-1/2 text-zinc-500 transition-colors hover:text-zinc-300"
              >
                {showPassword ? <ViewOff size={18} /> : <View size={18} />}
              </button>
            </div>
          </div>
        )}

        <Button
          variant="outline"
          size="lg"
          type="submit"
          disabled={isLoading}
          className={AUTH_PRIMARY_BUTTON}
        >
          {isLoading ? (
            <Loader className="size-5 animate-spin" />
          ) : showPasswordField ? (
            t("Sign in")
          ) : (
            t("Continue")
          )}
        </Button>
      </form>

      <p className="mt-6 text-[15px] text-zinc-400">
        {t("Don't have an account?")}{" "}
        <a
          href="/auth/signup"
          onClick={(event) => {
            event.preventDefault();
            router.push(authLink("signup", authDestination()));
          }}
          className={AUTH_LINK}
        >
          {t("Sign up")}
        </a>
      </p>

      <AuthDivider />
      <Button
        variant="outline"
        size="lg"
        onClick={handleGoogleSignIn}
        disabled={isLoading}
        className={AUTH_GOOGLE_BUTTON}
      >
        {isLoading ? (
          <Loader className="size-5 animate-spin text-zinc-500" />
        ) : (
          <>
            <GoogleIcon />
            {t("Continue with Google")}
          </>
        )}
      </Button>

      <AuthLegal lead="By signing in to Narrativee, you agree to our" />
    </AuthShell>
  );
}
