import Image from "next/image";
import { cn } from "@/lib/utils";
import { useLanguage } from "../providers/language-context";
import type { MediaSlotContent } from "./landing-content";

/** Shows a Narrativee image or video, or a labelled placeholder until one is set. */
export default function MediaSlot({
  slot,
  sizes,
  className,
}: {
  slot: MediaSlotContent;
  sizes: string;
  className?: string;
}): React.ReactNode {
  const { t } = useLanguage();
  const frame = cn(
    "relative overflow-hidden rounded-xl bg-[#f5f5f5] dark:bg-white/5",
    className,
  );

  if (!slot.media) {
    return (
      <div
        className={cn(
          frame,
          "flex items-center justify-center border border-dashed border-[#d4d4d4] dark:border-white/15 p-4 text-center text-sm text-[#8a8a8a]",
        )}
      >
        {t(slot.label)}
      </div>
    );
  }

  if (slot.media.type === "video") {
    return (
      <div className={frame}>
        <video
          aria-label={slot.media.alt}
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 size-full object-cover"
          src={slot.media.src}
        />
      </div>
    );
  }

  return (
    <div className={frame}>
      <Image
        src={slot.media.src}
        alt={slot.media.alt}
        fill
        sizes={sizes}
        className={
          slot.media.fit === "contain" ? "object-contain" : "object-cover"
        }
      />
    </div>
  );
}
