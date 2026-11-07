import type { MetadataRoute } from "next";

/** Keeps crawlers on the marketing pages and out of signed-in or private routes. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/workspace", "/admin", "/api", "/auth", "/share"],
    },
    sitemap: "https://narrativee.com/sitemap.xml",
  };
}
