"use client";

import { useId } from "react";

// A rising line across the hero, drawn in a 1200x400 box and stretched to the hero's width.
const GROWTH_PATH =
  "M0 390 C70 385 120 360 190 368 S320 330 400 318 S520 290 600 296 S720 250 800 232 S920 190 990 150 S1110 70 1200 18";

/** Decorative background for the home hero: a faint growth chart rising behind the headline. */
export default function HeroBackdrop(): React.ReactNode {
  const shadeId = useId();
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Hidden on phones, where the line would run through the subtitle. */}
      <svg
        viewBox="0 0 1200 400"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-[4%] hidden h-[70%] w-full opacity-60 md:block"
      >
        <defs>
          <linearGradient id={shadeId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff78e4" stopOpacity="0.18" />
            <stop offset="1" stopColor="#ff78e4" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* The light pink shade under the line, fading out toward the bottom. */}
        <path
          d={`${GROWTH_PATH} L1200 400 L0 400 Z`}
          fill={`url(#${shadeId})`}
        />
        <path
          d={GROWTH_PATH}
          fill="none"
          stroke="#ff78e4"
          strokeOpacity="0.35"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx="1192" cy="22" r="5" fill="#ff78e4" fillOpacity="0.6" />
      </svg>
    </div>
  );
}
