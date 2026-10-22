/** Platforms whose logo replaces their name on a creative card. */
export type CreativePlatform = "facebook";

const PLATFORM_LOGOS: Readonly<Record<string, CreativePlatform>> = {
  facebook: "facebook",
};
// Generated names read "<Platform> · <width> × <height> px · <title>".
const GENERATED_NAME = /^([^·]+?) · \d+ × \d+ px · (.+)$/;

/** Splits a generated creative name into its platform and the creative's own title. */
export function splitCreativeName(name: string): {
  platform: CreativePlatform | null;
  title: string;
} {
  const match = GENERATED_NAME.exec(name);
  if (!match) return { platform: null, title: name };
  const platform = PLATFORM_LOGOS[match[1]!.trim().toLowerCase()];
  return platform
    ? { platform, title: match[2]!.trim() }
    : { platform: null, title: name };
}
