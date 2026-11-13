"use client";

import { useId, useState, type FormEvent } from "react";
import { buttonVariants } from "@/components/ui/button";
import type { AdCheckInput } from "@/lib/api/ad-check";
import { cn } from "@/lib/utils";
import { AD_CHECK_COUNTRIES, DEFAULT_COUNTRY } from "./ad-check-countries";

const SELECT =
  "h-12 w-full rounded-xl border border-[#dcdcdc] bg-white px-4 text-base outline-none focus:border-[#171717] disabled:opacity-50";

/** The visitor's own website and the country whose ads to read. */
export default function AdCheckForm({
  isDisabled,
  onSubmit,
}: Readonly<{
  isDisabled: boolean;
  onSubmit: (input: AdCheckInput) => void;
}>): React.ReactNode {
  const id = useId();
  const [url, setUrl] = useState("");
  const [country, setCountry] = useState(DEFAULT_COUNTRY);

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (url.trim()) onSubmit({ url: url.trim(), country });
  }

  return (
    <form onSubmit={submit} className="rounded-3xl bg-[#f5f5f5] p-4 sm:p-6">
      <label htmlFor={`${id}-url`} className="mb-1.5 block text-sm font-semibold">
        Your website
      </label>
      <div className="flex items-center gap-2 rounded-full bg-white p-1.5 ring-1 ring-[#dcdcdc] focus-within:ring-2 focus-within:ring-[#171717]">
        <input
          id={`${id}-url`}
          type="text"
          inputMode="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          required
          minLength={3}
          maxLength={2048}
          autoCapitalize="none"
          autoComplete="url"
          spellCheck={false}
          placeholder="yourbrand.com"
          disabled={isDisabled}
          className="h-12 min-w-0 flex-1 bg-transparent pl-4 text-base outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={isDisabled}
          className={cn(
            buttonVariants({ variant: "primary", size: "lg" }),
            "h-12 shrink-0 whitespace-nowrap rounded-full px-4 py-0 text-sm disabled:opacity-60 sm:px-6",
          )}
        >
          Find my competitors&apos; ads
        </button>
      </div>
      <div className="mt-3 sm:w-56">
        <label
          htmlFor={`${id}-country`}
          className="mb-1.5 block text-sm font-semibold"
        >
          Country
        </label>
        <select
          id={`${id}-country`}
          value={country}
          onChange={(event) => setCountry(event.target.value)}
          disabled={isDisabled}
          className={SELECT}
        >
          {AD_CHECK_COUNTRIES.map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </div>
    </form>
  );
}
