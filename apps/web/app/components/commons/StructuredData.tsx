const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://narrativee.com/#organization",
      name: "Narrativee",
      url: "https://narrativee.com",
      logo: "https://narrativee.com/icon.png",
      email: "contact@narrativee.com",
    },
    {
      "@type": "SoftwareApplication",
      name: "Narrativee",
      url: "https://narrativee.com",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description:
        "Narrativee finds the Meta ads your competitors keep running the longest, shows you the patterns behind them, and makes your version from your website.",
      publisher: { "@id": "https://narrativee.com/#organization" },
    },
  ],
} as const;

/** Schema.org JSON-LD so search engines can identify the brand and product. */
export default function StructuredData(): React.ReactNode {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
    />
  );
}
