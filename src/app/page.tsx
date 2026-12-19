import type { Metadata } from "next";
import { getFeaturedProjects } from "@/data/projects";
import { certificates } from "@/data/certificates";
import { seminars } from "@/data/seminars";
import { skills } from "@/data/skills";
import HomeClient from "./HomeClient";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  const featuredProjects = getFeaturedProjects();

  return (
    <HomeClient 
      featuredProjects={featuredProjects} 
      certificates={certificates}
      seminars={seminars}
      dbSkills={skills}
    />
  );
}
