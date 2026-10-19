import type { Metadata } from "next";
import PricingContent from "./PricingContent";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Find your rhythm with Narrativee. Explore plans for creating on-brand social posts and ads with your AI brand designer.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "Pricing | Narrativee",
    description: "A creative partner for every stage of your brand.",
    url: "/pricing",
  },
};

export default function PricingPage() {
  return <PricingContent />;
}
