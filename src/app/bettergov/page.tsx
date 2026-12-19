import type { Metadata } from "next";
import BetterGovClient from "./BetterGovClient";

export const metadata: Metadata = {
  title: "BetterGov",
  description:
    "Interactive civic-tech contribution map across Pangasinan provinces, municipalities, and barangays under BetterGov.ph.",
  alternates: { canonical: "/bettergov" },
  openGraph: {
    title: "BetterGov — Erman Ace Cerujano",
    description:
      "Interactive civic-tech contribution map across Pangasinan provinces, municipalities, and barangays under BetterGov.ph.",
    url: "/bettergov",
  },
};

export default function BetterGovPage() {
  return <BetterGovClient />;
}
