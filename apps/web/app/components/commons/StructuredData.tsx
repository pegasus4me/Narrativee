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
        "Fresh Meta static ads for pet brands, built from the pet ads already winning in your category.",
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
