import type { Metadata } from "next";
import PricingContent from "./PricingContent";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Narrativee plans: fresh Meta static ads every month, built from the ads already winning in your market.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "Pricing | Narrativee",
    description: "Know what creative angles to test next, based on what's already working in your market.",
    url: "/pricing",
  },
};

export default function PricingPage() {
  return <PricingContent />;
}
