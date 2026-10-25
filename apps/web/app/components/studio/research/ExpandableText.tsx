"use client";

import { useState } from "react";
import { useLanguage } from "../../providers/language-context";

// Below this length the text fits its clamp, so a toggle would only add noise.
const MIN_EXPANDABLE_CHARS = 280;

/** Long agent prose clamped to a few lines, with a toggle to read the rest. */
export default function ExpandableText({
  text,
  className,
  clampClassName = "line-clamp-4",
}: {
  text: string;
  className: string;
  clampClassName?: string;
}): React.ReactNode {
  const { t } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(false);
  const isLong = text.length > MIN_EXPANDABLE_CHARS;
  return (
    <div>
      <p
        className={`${className} ${isLong && !isExpanded ? clampClassName : ""}`}
      >
        {text}
      </p>
      {isLong && (
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((current) => !current)}
          className="mt-1 text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          {t(isExpanded ? "Show less" : "Read more")}
        </button>
      )}
    </div>
  );
}
