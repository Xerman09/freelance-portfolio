export interface BetterGovContribution {
  title: string;
  detail: string;
  scope: "Province" | "Municipality" | "Barangay";
}

export type BetterGovStatus = "Active" | "Work in Progress";

export interface BetterGovProject {
  id: string;
  name: string;
  municipality: string;
  municipalityPsgc: string;
  province: string;
  provincePsgc: string;
  barangayCount: number;
  role: string;
  status: BetterGovStatus;
  url?: string;
  github?: string;
  image?: string;
  caseStudyHref?: string;
  summary: string;
  highlights: string[];
  contributions: BetterGovContribution[];
}

export interface BetterGovProvinceProject {
  id: string;
  name: string;
  province: string;
  provincePsgc: string;
  municipalityCount: number;
  role: string;
  status: BetterGovStatus;
  url?: string;
  github?: string;
  summary: string;
  highlights: string[];
  contributions: BetterGovContribution[];
}

export const PH_TOTAL_PROVINCES = 82;
export const PH_TOTAL_LGUS = 1642; // PSA PSGC: 149 cities + 1,493 municipalities

export const betterGovInfo = {
  id: "bettergov",
  organization: "BetterGov",
  url: "https://bettergov.ph",
  role: "Contributor",
  province: "Pangasinan",
  provincePsgc: "105500000",
  summary:
    "Volunteer-driven Philippine civic technology and open-source initiative focused on making local government data, public services, and civic information more accessible and transparent.",
};

export const betterGovProvinceProjects: BetterGovProvinceProject[] = [
  {
    id: "better-tarlac",
    name: "Better Tarlac Province",
    province: "Tarlac",
    provincePsgc: "306900000",
    municipalityCount: 18,
    role: "Contributor & Project Handler",
    status: "Work in Progress",
    url: "https://bettertarlac.org",
    github: "https://github.com/Xerman09/better-tarlac",
    summary:
      "Province-wide civic-tech initiative for the Province of Tarlac under BetterGov.ph — unifying provincial governance profiles, all 18 component municipalities and cities, public services, and open civic datasets.",
    highlights: [
      "Province-wide coverage across 17 municipalities & Tarlac City",
      "Provincial leadership, departments & public service indexing",
      "Standardized PSGC-aligned open civic data schemas",
    ],
    contributions: [
      {
        title: "Province-Wide LGU Coverage (18 LGUs)",
        detail: "Structuring unified civic profiles across all 17 municipalities and the City of Tarlac.",
        scope: "Province",
      },
      {
        title: "Provincial Governance & Directory Index",
        detail: "Organizing provincial officials, offices, and citizen-facing public service contacts.",
        scope: "Province",
      },
      {
        title: "Open Civic Data Standardization",
        detail: "Aligning Tarlac municipal and barangay datasets with BetterGov.ph schemas.",
        scope: "Municipality",
      },
    ],
  },
];

export const betterGovProjects: BetterGovProject[] = [
  {
    id: "better-rosales",
    name: "Better Rosales",
    municipality: "Rosales",
    municipalityPsgc: "105531000",
    province: "Pangasinan",
    provincePsgc: "105500000",
    barangayCount: 37,
    role: "Contributor & Project Handler",
    status: "Active",
    url: "https://betterrosales.org",
    github: "https://github.com/Xerman09/betterrosales",
    image: "/images/better-rosales/01-home-desktop.png",
    caseStudyHref: "/projects/better-rosales",
    summary:
      "Citizen-first, trilingual (EN / FIL / ILO) civic portal for the Municipality of Rosales, Pangasinan — unifying municipal services, 37 barangays, FY 2026 budget disclosures (₱394.28M), 2023–2026 ordinances, live weather/FX widgets, and a Highlight-to-Report correction workflow.",
    highlights: [
      "Trilingual EN / FIL / ILO DOM translation engine",
      "37 Barangays, FY 2026 Budget & 2023–2026 Ordinances",
      "Offline-ready PWA + Highlight-to-Report feedback",
    ],
    contributions: [
      {
        title: "37-Barangay Directory & Profiles",
        detail: "Indexed all 37 barangays of Rosales with searchable local profiles and civic contacts.",
        scope: "Barangay",
      },
      {
        title: "FY 2026 Budget & Ordinances Archive",
        detail: "Structured ₱394.28M municipal budget disclosures and 2023–2026 Sangguniang Bayan ordinances.",
        scope: "Municipality",
      },
      {
        title: "Trilingual EN / FIL / ILO Engine",
        detail: "Built client-side translation across English, Filipino, and Ilocano with offline PWA support.",
        scope: "Municipality",
      },
      {
        title: "Highlight-to-Report Citizen Feedback",
        detail: "Added inline text highlighting so residents can flag outdated or inaccurate public records.",
        scope: "Barangay",
      },
    ],
  },
  {
    id: "better-villasis",
    name: "Better Villasis",
    municipality: "Villasis",
    municipalityPsgc: "105547000",
    province: "Pangasinan",
    provincePsgc: "105500000",
    barangayCount: 21,
    role: "Contributor & Project Handler",
    status: "Work in Progress",
    url: "https://bettervillasis.vercel.app",
    github: "https://github.com/Xerman09/bettervillasis",
    summary:
      "Local civic-tech initiative for the Municipality of Villasis, Pangasinan — structuring public municipal profiles, local officials data, and citizen-accessible resources under BetterGov.",
    highlights: [
      "Municipal profile & local leadership indexing",
      "Open civic data formatting & maintenance",
      "Part of the Pangasinan BetterGov chapter effort",
    ],
    contributions: [
      {
        title: "Municipal Profile & Leadership Index",
        detail: "Structured executive, legislative, and municipal department directories for Villasis.",
        scope: "Municipality",
      },
      {
        title: "21-Barangay Baseline Mapping",
        detail: "Organized PSGC-aligned barangay identifiers and local civic resource scaffolding.",
        scope: "Barangay",
      },
      {
        title: "Pangasinan Chapter Data Standards",
        detail: "Aligned Villasis open civic datasets with BetterGov.ph schemas for province-wide reuse.",
        scope: "Province",
      },
    ],
  },
];
