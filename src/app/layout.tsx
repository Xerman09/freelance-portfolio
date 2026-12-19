import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DotBackground from "@/components/DotBackground";
import RevealObserver from "@/components/RevealObserver";
import { ThemeProvider } from "@/components/ThemeProvider";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const SITE_URL = "https://ermanacecerujano.com";
const description =
  "Official portfolio of Erman Ace Cerujano (Erman Ace M. Cerujano) — Full-stack Developer, System Analyst, and Systems Administrator from Pangasinan, Philippines. Building ERP, CRM, healthcare platforms, and mobile apps.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Erman Ace Cerujano — Full-stack Developer & Systems Administrator",
    template: "%s — Erman Ace Cerujano",
  },
  description,
  keywords: [
    "Erman Ace Cerujano",
    "Erman Ace M. Cerujano",
    "Erman Cerujano",
    "Ace Cerujano",
    "Xerman09",
    "Full-stack Developer Philippines",
    "Systems Administrator Pangasinan",
    "Computer Engineer",
    "WorkShift Mobile",
  ],
  authors: [{ name: "Erman Ace M. Cerujano", url: SITE_URL }],
  creator: "Erman Ace M. Cerujano",
  publisher: "Erman Ace Cerujano",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    locale: "en_PH",
    siteName: "Erman Ace Cerujano",
    title: "Erman Ace Cerujano — Full-stack Developer & Systems Administrator",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Erman Ace Cerujano — Full-stack Developer & Systems Administrator",
    description,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Erman Ace Cerujano",
      description,
    },
    {
      "@type": "ProfilePage",
      "@id": `${SITE_URL}/#profilepage`,
      url: SITE_URL,
      name: "Erman Ace Cerujano — Portfolio",
      mainEntity: { "@id": `${SITE_URL}/#person` },
      isPartOf: { "@id": `${SITE_URL}/#website` },
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: "Erman Ace Cerujano",
      alternateName: ["Erman Ace M. Cerujano", "Erman Cerujano", "Ace Cerujano", "Xerman09"],
      url: SITE_URL,
      image: `${SITE_URL}/profile.png`,
      jobTitle: "Full-stack Developer & Systems Administrator",
      description,
      email: "mailto:ermancerujano10@gmail.com",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Rosales",
        addressRegion: "Pangasinan",
        addressCountry: "PH",
      },
      alumniOf: {
        "@type": "CollegeOrUniversity",
        name: "Pangasinan State University",
      },
      sameAs: [
        "https://github.com/Xerman09",
        "https://www.linkedin.com/in/erman-ace-cerujano-20105b1b4",
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body
        className={`${plexSans.variable} ${plexMono.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <DotBackground />
          <Navbar />
          <main className="min-h-screen relative">
            {children}
          </main>
          <Footer />
          <RevealObserver />
        </ThemeProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
