import type { Metadata } from "next";

// The projects index is a client component, so its metadata lives here
export const metadata: Metadata = {
  // A plain string here would drop the root title template for the project pages below
  title: { default: "Work", template: "%s — Erman Ace Cerujano" },
  description: "Systems designed, built or deployed by Erman Ace Cerujano — business software for healthcare and schools, plus the infrastructure behind it.",
  alternates: { canonical: "/projects" },
  openGraph: {
    title: "Work — Erman Ace Cerujano",
    description: "Systems designed, built or deployed by Erman Ace Cerujano — business software for healthcare and schools, plus the infrastructure behind it.",
    url: "/projects",
  },
};

export default function ProjectsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
