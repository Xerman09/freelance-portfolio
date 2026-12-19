import type { Metadata } from "next"
import GitHubClient from "./GitHubClient"

export const metadata: Metadata = {
  title: "GitHub",
  description: "Open source projects and repositories by Erman Ace Cerujano on GitHub.",
  alternates: { canonical: "/github" },
  openGraph: {
    title: "GitHub — Erman Ace Cerujano",
    description: "Open source projects and repositories by Erman Ace Cerujano on GitHub.",
    url: "/github",
  },
}

export default function GitHubPage() {
  return <GitHubClient />
}
