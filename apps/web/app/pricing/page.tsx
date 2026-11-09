import type { Metadata } from "next";
import PricingContent from "./PricingContent";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Narrativee plans: fresh Meta static ads every month, built from the ads already winning in your market.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "Pricing | Narrativee",
    description: "A creative strategist on autopilot: Meta ads built on what already works.",
    url: "/pricing",
  },
};

export default function PricingPage() {
  return <PricingContent />;
}
