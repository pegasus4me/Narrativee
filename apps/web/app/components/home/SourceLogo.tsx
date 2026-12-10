"use client";

import {
  META_LOGO_URL,
  socialPlatformBackgrounds,
  socialPlatformLogos,
} from "@/lib/social-platform-logos";

/** Where a timeline event was found. */
export type TimelineSource =
  | "instagram"
  | "tiktok"
  | "trustpilot"
  | "reddit"
  | "google"
  | "meta";

/** A source's mark: the platform's white logo on its own colour, or Meta's full-colour logo. Decorative; the source is named in text beside it. */
export default function SourceLogo({
  source,
}: {
  source: TimelineSource;
}): React.ReactNode {
  if (source === "meta")
    return (
      <img
        src={META_LOGO_URL}
        width={24}
        height={24}
        alt=""
        aria-hidden="true"
        className="size-6 shrink-0 rounded-full bg-white object-contain p-1 ring-1 ring-border"
      />
    );
  return (
    <span
      aria-hidden="true"
      className="flex size-6 shrink-0 items-center justify-center rounded-full ring-1 ring-border"
      style={{ background: socialPlatformBackgrounds[source] }}
    >
      <img
        src={socialPlatformLogos[source]}
        width={12}
        height={12}
        alt=""
        className="size-3 brightness-0 invert"
      />
    </span>
  );
}
