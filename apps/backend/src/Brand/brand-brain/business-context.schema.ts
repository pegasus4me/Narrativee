import { z } from "zod";

export const businessContextKeys = {
  customerCategory: "business:customer-category",
  ageRange: "business:age-range",
  customerProfile: "business:customer-profile",
  expectations: "business:expectations",
} as const;

const ageRanges = [
  "Under 18",
  "18–24",
  "25–34",
  "35–44",
  "45–54",
  "55–64",
  "65+",
];

export const businessContextSchema = z.object({
  customerCategory: z.string().trim().min(1).max(120).optional(),
  ageRange: z
    .string()
    .max(100)
    .refine((value) => {
      if (value === "All ages") return true;
      const ranges = value.split(", ");
      return (
        ranges.length <= ageRanges.length &&
        new Set(ranges).size === ranges.length &&
        ranges.every((range) => ageRanges.includes(range))
      );
    }, "Choose valid age ranges or all ages")
    .optional(),
  customerProfile: z.string().trim().min(1).max(4000),
  expectations: z.string().trim().min(1).max(4000),
});
