import type { Metadata } from "next";
import { PetsLanding } from "../components/pets";

export const metadata: Metadata = {
  // Targets "pet marketing agency" and "pet food advertising", which people actually search.
  title: "Pet marketing agency alternative for Meta ads",
  description:
    "Pet food advertising and pet brand marketing on Meta, without a pet marketing agency: fresh static ads built from the pet ads already winning in your category.",
  alternates: { canonical: "/pets" },
  openGraph: {
    title: "Pet marketing without the agency | Narrativee",
    description:
      "Fresh Meta ads for your pet brand, without the agency.",
    url: "/pets",
  },
};

export default function PetsPage(): React.ReactNode {
  return <PetsLanding />;
}
