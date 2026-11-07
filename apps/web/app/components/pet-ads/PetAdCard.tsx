import type { PetAd } from "@/lib/api/pet-ads";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** One live ad: the creative, its copy and a link to the ad in Meta's Ad Library. */
export default function PetAdCard({
  ad,
  brandName,
}: Readonly<{ ad: PetAd; brandName: string }>): React.ReactNode {
  const startedAt = ad.startedAt ? new Date(ad.startedAt) : null;
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-[#ececec] p-3">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-[#f5f5f5]">
        {/* Remote Meta CDN image; next/image would need every fbcdn host whitelisted. */}
        <img
          src={ad.imageUrl}
          alt={`${brandName} Meta ad${ad.text ? `: ${ad.text.slice(0, 120)}` : ""}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-contain"
        />
      </div>
      {ad.text && (
        <p className="m-0 line-clamp-4 whitespace-pre-line text-sm text-[#525252]">
          {ad.text}
        </p>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 text-xs text-[#747474]">
        <span>
          {startedAt && !Number.isNaN(startedAt.getTime())
            ? `Running since ${DATE_FORMAT.format(startedAt)}`
            : "Running now"}
        </span>
        <a
          href={ad.sourceUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="font-semibold text-[#171717] underline-offset-2 hover:underline"
        >
          View in Ad Library
        </a>
      </div>
    </article>
  );
}
