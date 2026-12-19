import type { Metadata } from "next";
import { seminars } from "@/data/seminars";
import SeminarsClient from "./SeminarsClient";

export const metadata: Metadata = {
  title: "Seminars",
  description: "Talks, workshops and events attended by Erman Ace Cerujano.",
  alternates: { canonical: "/seminars" },
  openGraph: {
    title: "Seminars — Erman Ace Cerujano",
    description: "Talks, workshops and events attended by Erman Ace Cerujano.",
    url: "/seminars",
  },
};

export default function SeminarsPage() {

  return <SeminarsClient seminars={seminars} />;
}
