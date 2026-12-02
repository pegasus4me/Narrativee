"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { usePostHog } from "posthog-js/react";
import { importAdCheck, type ImportResult } from "@/lib/api/ad-check";
import { listBrands, type Brand } from "@/lib/api/brands";
import { websiteSetupPath } from "@/lib/auth-destination";

const BUTTON =
  "inline-flex h-12 items-center justify-center rounded-xl bg-[#171717] px-6 text-base font-semibold text-white hover:bg-black disabled:opacity-60";

/** Offers to save the check's competitors and ads in one of the signed-in user's Brand Brains. */
export default function AdCheckImport({
  checkId,
  competitorCount,
  website,
}: Readonly<{
  checkId: string;
  competitorCount: number;
  website: string;
}>): React.ReactNode {
  const id = useId();
  const posthog = usePostHog();
  const [brands, setBrands] = useState<readonly Brand[] | null>(null);
  const [brandId, setBrandId] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;
    listBrands()
      .then((list) => {
        if (isCancelled) return;
        const real = list.filter(({ provisional }) => !provisional);
        setBrands(real);
        setBrandId(real[0]?.id ?? "");
      })
      .catch(() => {
        if (!isCancelled) setBrands([]);
      });
    return () => {
      isCancelled = true;
    };
  }, []);

  async function runImport(): Promise<void> {
    setIsImporting(true);
    setError(null);
    posthog?.capture("ad_check_import_clicked");
    try {
      setResult(await importAdCheck(checkId, brandId));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "The import failed. Please retry.",
      );
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="rounded-3xl border border-[#171717] p-5 sm:p-6"
    >
      <h2
        id={`${id}-title`}
        className="m-0 text-2xl font-semibold tracking-[-0.03em]"
      >
        Import these {competitorCount} competitors and their ads into your Brand
        Brain
      </h2>
      <p className="m-0 mt-2 text-[#525252]">
        Narrativee keeps watching them for you and turns what lasts into your
        next ads.
      </p>
      {result ? (
        <div className="mt-4">
          <p role="status" className="m-0 font-semibold">
            Imported {result.competitors} new{" "}
            {result.competitors === 1 ? "competitor" : "competitors"} and{" "}
            {result.ads} {result.ads === 1 ? "ad" : "ads"}.
          </p>
          <Link
            href={`/workspace/brand-brain?brandId=${encodeURIComponent(brandId)}`}
            className={`${BUTTON} mt-3`}
          >
            See them in your workspace
          </Link>
        </div>
      ) : brands === null ? (
        <p className="m-0 mt-4 text-[#747474]">Loading your brands…</p>
      ) : brands.length === 0 ? (
        <div className="mt-4">
          <p className="m-0 text-[#525252]">
            You have no brand in Narrativee yet. Create it from your website
            first, then run this check again to import.
          </p>
          <Link href={websiteSetupPath(website)} className={`${BUTTON} mt-3`}>
            Create my brand
          </Link>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          {brands.length > 1 && (
            <div className="sm:w-64">
              <label
                htmlFor={`${id}-brand`}
                className="mb-1.5 block text-sm font-semibold"
              >
                Brand
              </label>
              <select
                id={`${id}-brand`}
                value={brandId}
                onChange={(event) => setBrandId(event.target.value)}
                className="h-12 w-full rounded-xl border border-[#dcdcdc] bg-white px-4 text-base"
              >
                {brands.map(({ id: value, name }) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            type="button"
            onClick={() => void runImport()}
            disabled={isImporting || !brandId}
            className={BUTTON}
          >
            {isImporting
              ? "Importing…"
              : brands.length === 1
                ? `Import into ${brands[0]?.name ?? "my Brand Brain"}`
                : "Import into my Brand Brain"}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="m-0 mt-3 text-[#8f1d1d]">
          {error}
        </p>
      )}
    </section>
  );
}
