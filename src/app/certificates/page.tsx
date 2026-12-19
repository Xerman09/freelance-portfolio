import type { Metadata } from "next";
import { certificates } from "@/data/certificates";
import CertificatesClient from "./CertificatesClient";

export const metadata: Metadata = {
  title: "Certificates",
  description: "Professional certificates and eligibility earned by Erman Ace Cerujano.",
  alternates: { canonical: "/certificates" },
  openGraph: {
    title: "Certificates — Erman Ace Cerujano",
    description: "Professional certificates and eligibility earned by Erman Ace Cerujano.",
    url: "/certificates",
  },
};

export default function CertificatesPage() {
  return <CertificatesClient certificates={certificates} />;
}
