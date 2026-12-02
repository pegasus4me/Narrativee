import { countryFlag } from "@/app/components/studio/country-flag";

/** "FR" becomes "🇫🇷 France"; a code the runtime cannot name stays as the code. */
export function formatMarkets(codes: readonly string[]): string[] {
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  return codes.map((code) => {
    try {
      return `${countryFlag(code)} ${names.of(code) ?? code}`;
    } catch {
      return code;
    }
  });
}
