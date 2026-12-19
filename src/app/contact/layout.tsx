import type { Metadata } from "next";

// The contact page is a client component, so its metadata lives here
export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Erman Ace Cerujano about project work or server and infrastructure problems.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact — Erman Ace Cerujano",
    description: "Get in touch with Erman Ace Cerujano about project work or server and infrastructure problems.",
    url: "/contact",
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
