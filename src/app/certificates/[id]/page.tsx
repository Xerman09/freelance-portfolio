import { certificates, getCertificateById } from "@/data/certificates";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CertificateClient from "./CertificateClient";

export async function generateStaticParams() {
  return certificates.map((cert) => ({
    id: cert.id,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const certificate = getCertificateById((await params).id);
  if (!certificate) return {};
  return {
    title: certificate.title,
    description: `${certificate.title} — ${certificate.issuer}`,
    alternates: { canonical: `/certificates/${certificate.id}` },
    openGraph: certificate.image ? { images: [certificate.image] } : undefined,
  };
}

export default async function CertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const certificate = getCertificateById(id);

  if (!certificate) {
    notFound();
  }

  const certJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://ermanacecerujano.com" },
          { "@type": "ListItem", position: 2, name: "Certificates", item: "https://ermanacecerujano.com/certificates" },
          { "@type": "ListItem", position: 3, name: certificate.title, item: `https://ermanacecerujano.com/certificates/${certificate.id}` },
        ],
      },
      {
        "@type": "EducationalOccupationalCredential",
        name: certificate.title,
        recognizedBy: { "@type": "Organization", name: certificate.issuer },
        url: `https://ermanacecerujano.com/certificates/${certificate.id}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(certJsonLd) }}
      />
      <CertificateClient certificate={certificate} />
    </>
  );
}
