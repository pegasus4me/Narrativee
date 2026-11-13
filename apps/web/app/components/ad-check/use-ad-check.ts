"use client";

import { useCallback, useEffect, useState } from "react";
import { usePostHog } from "posthog-js/react";
import { authClient } from "@/lib/auth-client";
import {
  AdCheckError,
  getAdCheck,
  startAdCheck,
  type AdCheckInput,
  type AdCheckView,
} from "@/lib/api/ad-check";

const STORAGE_KEY = "ad_check_pending";
const POLL_MS = 3000;

interface Pending {
  readonly id: string;
  readonly website: string;
}

function readPending(): Pending | null {
  try {
    const parsed: unknown = JSON.parse(
      sessionStorage.getItem(STORAGE_KEY) ?? "null",
    );
    return typeof parsed === "object" &&
      parsed !== null &&
      "id" in parsed &&
      typeof parsed.id === "string" &&
      "website" in parsed &&
      typeof parsed.website === "string"
      ? { id: parsed.id, website: parsed.website }
      : null;
  } catch {
    return null;
  }
}

/** Storage can be unavailable; the visitor then just reruns the check after logging in. */
function writePending(pending: Pending | null): void {
  try {
    if (pending) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignored */
  }
}

export interface AdCheckState {
  readonly view: AdCheckView | null;
  readonly website: string;
  readonly isSignedIn: boolean;
  readonly isStarting: boolean;
  readonly error: string | null;
  readonly start: (input: AdCheckInput) => Promise<void>;
  readonly trackLoginClick: () => void;
}

/**
 * Starts a check of the visitor's site and follows it until it finishes. The check id is
 * kept for the tab, so the visitor who signs up returns to the same check, now unlocked.
 */
export function useAdCheck(): AdCheckState {
  const posthog = usePostHog();
  const { data: session } = authClient.useSession();
  const userId = session?.user.id ?? null;
  const [pending, setPending] = useState<Pending | null>(null);
  const [view, setView] = useState<AdCheckView | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setPending(readPending()), []);

  useEffect(() => {
    if (!pending) return;
    let isCancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async (): Promise<void> => {
      try {
        const next = await getAdCheck(pending.id);
        if (isCancelled) return;
        setView(next);
        if (next.step !== "done" && next.step !== "failed")
          timer = setTimeout(() => void poll(), POLL_MS);
      } catch (cause) {
        if (isCancelled) return;
        if (cause instanceof AdCheckError && cause.status === 404) {
          writePending(null);
          setPending(null);
        }
        setError(
          cause instanceof Error ? cause.message : "The check was interrupted.",
        );
      }
    };
    void poll();
    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
    // The user id is a dependency so the same check is read again, unlocked, right after sign-in.
  }, [pending, userId]);

  const start = useCallback(
    async (input: AdCheckInput): Promise<void> => {
      setIsStarting(true);
      setError(null);
      setView(null);
      try {
        const id = await startAdCheck(input);
        const next = { id, website: input.url };
        writePending(next);
        setPending(next);
        posthog?.capture("ad_check_run", { country: input.country });
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : "The check could not be started. Please retry shortly.",
        );
      } finally {
        setIsStarting(false);
      }
    },
    [posthog],
  );

  return {
    view,
    website: pending?.website ?? "",
    isSignedIn: userId !== null,
    isStarting,
    error,
    start,
    trackLoginClick: () => posthog?.capture("ad_check_login_clicked"),
  };
}
