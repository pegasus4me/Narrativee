"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useState, type FormEvent, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/motion/select";
import {
  searchAdReferences,
  importAdReference,
  type AdSearchInput,
  type AdReference,
} from "@/lib/api/ad-references";
import { dispatchStudioCanvasEvent } from "@/lib/api/studio";
import AdReferenceCard from "./AdReferenceCard";

const categories = [
  ["skincare", "Skincare"],
  ["cosmetics", "Cosmetics"],
  ["fashion", "Fashion & clothing"],
  ["jewelry", "Jewelry"],
  ["food", "Food & beverages"],
  ["coffee", "Coffee"],
  ["furniture", "Home & furniture"],
  ["fitness", "Fitness"],
  ["pets", "Pets"],
  ["electronics", "Electronics"],
  ["travel", "Travel"],
  ["software", "Software"],
] as const;
const platforms = [
  ["FACEBOOK", "Facebook"],
  ["INSTAGRAM", "Instagram"],
  ["MESSENGER", "Messenger"],
  ["AUDIENCE_NETWORK", "Audience Network"],
  ["WHATSAPP", "WhatsApp"],
  ["THREADS", "Threads"],
] as const;
const countryLanguages: Record<string, string> = {
  FR: "fr",
  US: "en",
  GB: "en",
  DE: "de",
  CA: "en",
};

function AdReferencesSurface({
  inline,
  children,
}: {
  inline: boolean;
  children: ReactNode;
}) {
  return inline ? children : <Dialog.Portal>{children}</Dialog.Portal>;
}

export default function StudioAdReferences({
  projectId,
  disabled,
  onBusyChange,
  onSelected,
  inline = false,
  viewOnly = false,
  addToCanvas = true,
}: {
  projectId: string;
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
  onSelected: (image: {
    id: string;
    name: string;
    advertiser: string;
  }) => void;
  inline?: boolean;
  viewOnly?: boolean;
  /** Off where no canvas is open; generation reads the selected image directly. */
  addToCanvas?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("FR");
  const [language, setLanguage] = useState("auto");
  const [mediaType, setMediaType] =
    useState<AdSearchInput["mediaType"]>("IMAGE");
  const [publisherPlatforms, setPublisherPlatforms] = useState<
    AdSearchInput["publisherPlatforms"]
  >([]);
  const [dateMin, setDateMin] = useState("");
  const [dateMax, setDateMax] = useState("");
  const [exactPhrase, setExactPhrase] = useState(false);
  const [items, setItems] = useState<AdReference[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [lastSearch, setLastSearch] = useState<Omit<
    AdSearchInput,
    "cursor"
  > | null>(null);
  const [searching, setSearching] = useState(false);
  const [selecting, setSelecting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search(more = false) {
    if (searching || selecting) return;
    const input =
      more && lastSearch
        ? lastSearch
        : {
            query: query.trim(),
            country,
            mediaType,
            publisherPlatforms,
            languages:
              language === "any"
                ? []
                : language === "auto"
                  ? countryLanguages[country]
                    ? [countryLanguages[country]]
                    : []
                  : [language],
            ...(dateMin ? { dateMin } : {}),
            ...(dateMax ? { dateMax } : {}),
            exactPhrase,
          };
    if (input.query.length < 2) return;
    setSearching(true);
    setError(null);
    if (!more) {
      setItems([]);
      setCursor(null);
    }
    try {
      const result = await searchAdReferences(projectId, {
        ...input,
        ...(more && cursor ? { cursor } : {}),
      });
      const matchingItems =
        input.mediaType === "IMAGE"
          ? result.items.filter((ad) => !ad.videoUrl)
          : result.items;
      setItems((current) => [
        ...new Map(
          [...(more ? current : []), ...matchingItems].map((ad) => [ad.id, ad]),
        ).values(),
      ]);
      setCursor(result.cursor);
      setLastSearch(input);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Search failed. Please retry.",
      );
    } finally {
      setSearching(false);
    }
  }

  async function select(ad: AdReference) {
    if (!ad.imageUrl || selecting || disabled) return;
    setSelecting(ad.id);
    setError(null);
    onBusyChange(true);
    try {
      const image = await importAdReference(projectId, ad.imageUrl);
      const name = `Meta ad · ${ad.advertiser} · ${ad.id}`.slice(0, 255);
      if (addToCanvas)
        await dispatchStudioCanvasEvent(projectId, {
          type: "image_upload",
          image: { ...image, name },
        });
      onSelected({ id: image.id, name, advertiser: ad.advertiser });
      setOpen(false);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Reference could not be added. Please retry.",
      );
    } finally {
      setSelecting(null);
      onBusyChange(false);
    }
  }

  return (
    <Dialog.Root
      open={inline || open}
      modal={!inline}
      onOpenChange={(value) => {
        if (!selecting) setOpen(value);
      }}
    >
      {!inline && (
        <Dialog.Trigger asChild>
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled}
            className="h-9 gap-1.5 rounded-full px-3 text-xs"
          >
            <Search size={15} />
            Ad references
          </Button>
        </Dialog.Trigger>
      )}
      <AdReferencesSurface inline={inline}>
        {!inline && (
          <Dialog.Overlay className="fixed inset-0 z-[1200] bg-black/30 backdrop-blur-sm" />
        )}
        <Dialog.Content
          className={
            inline
              ? "flex w-full flex-col  bg-background p-5 sm:p-7"
              : "fixed left-1/2 top-1/2 z-[1201] flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl border border-border bg-background p-5 shadow-xl sm:p-7"
          }
        >
          {!inline && (
            <Dialog.Close
              disabled={Boolean(selecting)}
              aria-label="Close ad references"
              className="absolute right-4 top-4 hover:bg-muted"
            >
              <X size={18} />
            </Dialog.Close>
          )}
          <Dialog.Title className="pr-6 text-2xl font-semibold">
            Find an ad reference
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-sm text-muted-foreground">
            {viewOnly
              ? "Explore active Facebook and Instagram ads and open them on Meta to see the full creative. Coverage varies by country and ad type."
              : "Explore active Facebook and Instagram ads. Open ads on Meta to see their visuals, or add an available image to your brief. Meta API coverage varies by country and ad type."}
          </Dialog.Description>
          <form
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              void search();
            }}
            className="my-5 flex flex-wrap gap-2"
          >
            <Select
              value={query}
              onValueChange={setQuery}
              disabled={searching || Boolean(selecting)}
              className="relative z-20 min-w-0 flex-1 basis-full sm:basis-auto"
            >
              <SelectTrigger className="h-10 bg-muted">
                <SelectValue placeholder="Choose a sector" />
              </SelectTrigger>
              <SelectContent className="max-h-52 overflow-y-auto">
                {categories.map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <input
              aria-label="Search ads by keyword or brand"
              placeholder="Keyword or brand"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              maxLength={100}
              disabled={searching || Boolean(selecting)}
              className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm"
            />
            <select
              aria-label="Country"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              disabled={searching || Boolean(selecting)}
              className="h-10 rounded-xl border border-border bg-background px-2 text-sm"
            >
              <option value="ALL">All countries</option>
              <option value="FR">France</option>
              <option value="US">United States</option>
              <option value="GB">United Kingdom</option>
              <option value="DE">Germany</option>
              <option value="CA">Canada</option>
            </select>
            <details className="basis-full rounded-xl border border-border px-3 py-2">
              <summary className="cursor-pointer text-sm font-medium">
                Inspiration filters
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <label className="grid gap-1 text-xs text-muted-foreground">
                  Creative format
                  <select
                    value={mediaType}
                    onChange={(event) =>
                      setMediaType(
                        event.target.value as AdSearchInput["mediaType"],
                      )
                    }
                    disabled={searching || Boolean(selecting)}
                    className="h-9 rounded-lg border border-border bg-background px-2 text-sm text-foreground"
                  >
                    <option value="ALL">Any format</option>
                    <option value="IMAGE">Image</option>
                    <option value="VIDEO">Video</option>
                    <option value="MEME">Meme</option>
                    <option value="NONE">No media</option>
                  </select>
                </label>
                <label className="grid gap-1 text-xs text-muted-foreground">
                  Ad language
                  <select
                    value={language}
                    onChange={(event) => setLanguage(event.target.value)}
                    disabled={searching || Boolean(selecting)}
                    className="h-9 rounded-lg border border-border bg-background px-2 text-sm text-foreground"
                  >
                    <option value="auto">Match country</option>
                    <option value="any">Any language</option>
                    <option value="fr">French</option>
                    <option value="en">English</option>
                    <option value="de">German</option>
                    <option value="es">Spanish</option>
                  </select>
                </label>
                <label className="grid gap-1 text-xs text-muted-foreground">
                  Delivered from
                  <input
                    type="date"
                    value={dateMin}
                    max={dateMax || undefined}
                    onChange={(event) => setDateMin(event.target.value)}
                    disabled={searching || Boolean(selecting)}
                    className="h-9 rounded-lg border border-border bg-background px-2 text-sm text-foreground"
                  />
                </label>
                <label className="grid gap-1 text-xs text-muted-foreground">
                  Delivered through
                  <input
                    type="date"
                    value={dateMax}
                    min={dateMin || undefined}
                    onChange={(event) => setDateMax(event.target.value)}
                    disabled={searching || Boolean(selecting)}
                    className="h-9 rounded-lg border border-border bg-background px-2 text-sm text-foreground"
                  />
                </label>
                <fieldset className="sm:col-span-2 lg:col-span-3">
                  <legend className="mb-2 text-xs text-muted-foreground">
                    Platforms
                  </legend>
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {platforms.map(([value, label]) => (
                      <label
                        key={value}
                        className="flex items-center gap-2 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={publisherPlatforms.includes(value)}
                          onChange={(event) =>
                            setPublisherPlatforms((current) =>
                              event.target.checked
                                ? [...current, value]
                                : current.filter(
                                    (platform) => platform !== value,
                                  ),
                            )
                          }
                          disabled={searching || Boolean(selecting)}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="flex items-center gap-2 text-sm sm:col-span-2 lg:col-span-3">
                  <input
                    type="checkbox"
                    checked={exactPhrase}
                    onChange={(event) => setExactPhrase(event.target.checked)}
                    disabled={searching || Boolean(selecting)}
                  />
                  Match the exact search phrase
                </label>
              </div>
            </details>
            <Button
              type="submit"
              size="default"
              disabled={
                searching || Boolean(selecting) || query.trim().length < 2
              }
            >
              {searching ? "Searching…" : "Search"}
            </Button>
          </form>
          {error && (
            <p role="alert" className="mb-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="min-h-32 overflow-y-auto p-1">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((ad) => (
                <AdReferenceCard
                  key={ad.id}
                  ad={ad}
                  busy={selecting === ad.id}
                  disabled={disabled || Boolean(selecting)}
                  onSelect={() => void select(ad)}
                  viewOnly={viewOnly}
                />
              ))}
            </div>
            {!items.length && (
              <p
                role="status"
                className="py-10 text-center text-sm text-muted-foreground"
              >
                {searching
                  ? "Finding references…"
                  : lastSearch && !error
                    ? "No ads found. Try another keyword or country."
                    : "Choose a category or enter a keyword to find ads."}
              </p>
            )}
            {cursor && (
              <div className="pt-5 text-center">
                <Button
                  variant="outline"
                  disabled={searching || Boolean(selecting)}
                  onClick={() => void search(true)}
                >
                  {searching ? "Loading…" : "Load more"}
                </Button>
              </div>
            )}
          </div>
        </Dialog.Content>
      </AdReferencesSurface>
    </Dialog.Root>
  );
}
