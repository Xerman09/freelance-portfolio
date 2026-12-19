import { Project } from "./types";

import data from "./data.json";

export const projects: Project[] = data.projects as Project[];

// Work page tabs, in display order. A category needs a line here to get its own tab.
export const categoryLabels: Record<string, string> = {
  LANDING: "Landing Pages",
  SYSTEM: "Web Systems",
  MOBILE: "Mobile Apps",
  SERVER: "Server Management",
  IOT: "IoT Systems",
};

// A mobile app's screenshots for the phone showcase. Put them on the project's modules to give each
// a caption, or in its images list to show them without one.
export type AppScreen = { src: string; title?: string; description?: string };

export function screensOf(project: Project): AppScreen[] {
  const captioned = project.modules
    .filter((mod) => mod.image)
    .map((mod) => ({ src: mod.image as string, title: mod.title, description: mod.description }));
  return [...captioned, ...project.images.map((image) => ({ src: image.url }))];
}

export function getProjectById(id: string): Project | undefined {
  return projects.find((p) => p.id === id);
}

export function getProjectsByCategory(category: string): Project[] {
  return projects.filter((p) => p.category === category);
}

export function getFeaturedProjects(): Project[] {
  return projects.filter((p) => p.featured);
}
