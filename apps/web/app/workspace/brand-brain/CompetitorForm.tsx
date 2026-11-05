"use client";

import { useState, type FormEvent } from "react";
import {
  createBrandCompetitor,
  updateBrandCompetitor,
  type BrandCompetitor,
  type CompetitorType,
} from "@/lib/api/brand-brain";
import { useLanguage } from "@/app/components/providers/language-context";

const INPUT_CLASS =
  "mt-2 h-10 w-full rounded-lg border border-neutral-200 bg-white px-3 text-sm font-normal outline-none focus:border-neutral-400 dark:border-transparent dark:bg-[#1e1f23] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-zinc-600";

/** Adds a competitor, or edits one, with the fields the research agents use. */
export function CompetitorForm({
  brandId,
  competitor,
  onSaved,
  onCancel,
}: {
  brandId: string;
  competitor?: BrandCompetitor;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}): React.ReactNode {
  const { t } = useLanguage();
  const [name, setName] = useState(competitor?.name ?? "");
  const [type, setType] = useState<CompetitorType>(
    competitor?.type ?? "direct",
  );
  const [domain, setDomain] = useState(competitor?.domain ?? "");
  const [metaPageId, setMetaPageId] = useState(competitor?.metaPageId ?? "");
  const [tiktokHandle, setTiktokHandle] = useState(
    competitor?.tiktokHandle ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving || !name.trim()) return;
    setSaving(true);
    setError(null);
    const fields = {
      name: name.trim(),
      type,
      domain: domain.trim() || null,
      metaPageId: metaPageId.trim() || null,
      tiktokHandle: tiktokHandle.trim() || null,
    };
    try {
      if (competitor) await updateBrandCompetitor(brandId, competitor.id, fields);
      else await createBrandCompetitor(brandId, fields);
      await onSaved();
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Could not save competitor";
      // The API answers every rejected field with this one message, so name the fields to check.
      setError(
        message === "Invalid Brand Brain input"
          ? t(
              "Check the domain, the page ID (digits only) and the TikTok handle.",
            )
          : message,
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="space-y-5 rounded-xl border border-dashed border-neutral-200 p-4 sm:p-5 dark:border-white/10"
    >
      <h3 className="text-base font-medium">
        {t(competitor ? "Edit competitor" : "Add a competitor")}
      </h3>
      <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          {t("Brand name")}
          <input
            required
            maxLength={120}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoFocus
            className={INPUT_CLASS}
          />
        </label>
        <label className="block text-sm font-medium">
          {t("Type")}
          <select
            value={type}
            onChange={(event) =>
              setType(event.target.value === "substitute" ? "substitute" : "direct")
            }
            className={INPUT_CLASS}
          >
            <option value="direct">{t("Direct: sells the same product")}</option>
            <option value="substitute">
              {t("Substitute: meets the same need differently")}
            </option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          {t("Website domain")}
          <input
            value={domain}
            onChange={(event) => setDomain(event.target.value)}
            placeholder="rival.com"
            className={INPUT_CLASS}
          />
        </label>
        <label className="block text-sm font-medium">
          {t("Meta page ID")}
          <input
            inputMode="numeric"
            value={metaPageId}
            onChange={(event) => setMetaPageId(event.target.value)}
            placeholder="123456789012345"
            className={INPUT_CLASS}
          />
        </label>
        <label className="block text-sm font-medium">
          {t("TikTok handle")}
          <input
            value={tiktokHandle}
            onChange={(event) => setTiktokHandle(event.target.value)}
            placeholder="@rival"
            className={INPUT_CLASS}
          />
        </label>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          disabled={saving || !name.trim()}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-40"
        >
          {t(saving ? "Saving…" : "Save competitor")}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="text-sm text-muted-foreground underline disabled:opacity-40"
        >
          {t("Cancel")}
        </button>
      </div>
    </form>
  );
}
