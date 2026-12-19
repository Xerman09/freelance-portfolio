import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Erman Ace Cerujano — Portfolio",
    short_name: "EA Cerujano",
    description:
      "Official portfolio of Erman Ace Cerujano — Full-stack Developer, System Analyst, and Systems Administrator.",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#d4af37",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/brand/logo-app-icon-1024.png",
        sizes: "1024x1024",
        type: "image/png",
      },
    ],
  };
}
