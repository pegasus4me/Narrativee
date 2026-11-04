import type { Metadata } from "next";
import { PetsLanding } from "../components/pets";

export const metadata: Metadata = {
  title: "Meta ads for pet brands",
  description:
    "Fresh, on-brand Meta static ads for pet brands, built from the pet ads already winning in your category. No briefs, no agency back-and-forth.",
  alternates: { canonical: "/pets" },
  openGraph: {
    title: "Meta ads for pet brands | Narrativee",
    description:
      "Fresh Meta ads for your pet brand, without the agency.",
    url: "/pets",
  },
};

export default function PetsPage(): React.ReactNode {
  return <PetsLanding />;
}
