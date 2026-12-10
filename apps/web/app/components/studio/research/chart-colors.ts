// Literal class strings so Tailwind keeps them; light/dark steps checked with the dataviz palette validator.

/** Categorical slots in fixed order: slot n always goes to the nth largest share. */
export const SERIES_STROKE = [
  "stroke-[#2a78d6] dark:stroke-[#3987e5]",
  "stroke-[#eb6834] dark:stroke-[#d95926]",
  "stroke-[#1baf7a] dark:stroke-[#199e70]",
  "stroke-[#eda100] dark:stroke-[#c98500]",
] as const;

export const SERIES_DOT = [
  "bg-[#2a78d6] dark:bg-[#3987e5]",
  "bg-[#eb6834] dark:bg-[#d95926]",
  "bg-[#1baf7a] dark:bg-[#199e70]",
  "bg-[#eda100] dark:bg-[#c98500]",
] as const;

/** Folded remainder ("Other") and empty share. */
export const REST_STROKE = "stroke-muted-foreground/30";
export const REST_DOT = "bg-muted-foreground/30";

/** Single-series columns use slot 1. */
export const COLUMN_FILL =
  "bg-[#2a78d6] dark:bg-[#3987e5] group-hover:bg-[#1c5fae] dark:group-hover:bg-[#6aa6ee]";
