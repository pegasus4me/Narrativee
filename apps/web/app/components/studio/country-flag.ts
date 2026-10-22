/** Emoji flag for an ISO 3166 alpha-2 country code ("FR" → 🇫🇷). */
export function countryFlag(code: string): string {
  return String.fromCodePoint(
    ...Array.from(code, (character) => 127397 + character.charCodeAt(0)),
  );
}
