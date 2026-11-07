import type { Metadata } from "next";
import PricingContent from "./PricingContent";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Narrativee plans for pet brands: fresh Meta static ads every month, built from the pet ads already winning in your category.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "Pricing | Narrativee",
    description: "Fresh Meta ads for your pet brand, without the agency.",
    url: "/pricing",
  },
};

export default function PricingPage() {
  return <PricingContent />;
}
