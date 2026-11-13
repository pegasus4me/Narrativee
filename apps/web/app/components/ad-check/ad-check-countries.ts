export const DEFAULT_COUNTRY = "US";

/** Countries offered by the check; the ad library is searched one country at a time. */
export const AD_CHECK_COUNTRIES: readonly {
  readonly code: string;
  readonly name: string;
}[] = [
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" },
  { code: "GB", name: "United Kingdom" },
  { code: "AU", name: "Australia" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
];
