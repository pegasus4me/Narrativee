const iconBase = "https://cdn.jsdelivr.net/npm/simple-icons@11.15.0/icons";

export const socialPlatformBackgrounds: Record<string, string> = {
  instagram:
    "linear-gradient(45deg, #feda75, #fa7e1e, #d62976, #962fbf, #4f5bd5)",
  tiktok: "#000000",
  facebook: "#0866ff",
  linkedin: "#0a66c2",
  x: "#000000",
  youtube: "#ff0000",
  pinterest: "#e60023",
  threads: "#000000",
  trustpilot: "#00b67a",
  reddit: "#ff4500",
  google: "#4285f4",
};

export const socialPlatformLogos: Record<string, string> = Object.fromEntries(
  Object.keys(socialPlatformBackgrounds).map((platform) => [
    platform,
    `${iconBase}/${platform}.svg`,
  ]),
);

/** Full-colour Meta logo used wherever the Meta Ads connection is mentioned. */
export const META_LOGO_URL =
  "https://raw.githubusercontent.com/lobehub/lobe-icons/refs/heads/master/packages/static-png/light/meta-color.png";
