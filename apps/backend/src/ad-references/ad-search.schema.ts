import { z } from "zod";

const MAX_COUNTRIES = 25;

/** The ad search a visitor can send: validated here, typed for the web. */
export const adSearchSchema = z
  .object({
    query: z.string().trim().min(2).max(100),
    country: z
      .string()
      .regex(/^(ALL|[A-Z]{2})$/)
      .default("ALL"),
    /** Several countries at once; replaces country on Meta's own API. */
    countries: z
      .array(z.string().regex(/^(ALL|[A-Z]{2})$/))
      .max(MAX_COUNTRIES)
      .optional(),
    cursor: z.string().max(20000).optional(),
    mediaType: z.enum(["ALL", "IMAGE", "VIDEO", "MEME", "NONE"]).default("ALL"),
    publisherPlatforms: z
      .array(
        z.enum([
          "FACEBOOK",
          "INSTAGRAM",
          "AUDIENCE_NETWORK",
          "MESSENGER",
          "WHATSAPP",
          "OCULUS",
          "THREADS",
          "STREAMING_SERVICES",
        ]),
      )
      .max(8)
      .default([]),
    languages: z
      .array(z.string().regex(/^[a-z]{2,3}$/))
      .max(5)
      .default([]),
    dateMin: z.iso.date().optional(),
    dateMax: z.iso.date().optional(),
    exactPhrase: z.boolean().default(false),
    pageIds: z.array(z.string().regex(/^\d+$/)).max(10).optional(),
  })
  .refine(
    ({ dateMin, dateMax }) => !dateMin || !dateMax || dateMin <= dateMax,
    { path: ["dateMax"], message: "End date must be on or after start date" },
  );
export type AdSearchInput = z.infer<typeof adSearchSchema>;
