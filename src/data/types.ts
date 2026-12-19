export interface ProjectImage {
  id: string;
  url: string;
  projectId: string;
}

export interface ProjectModule {
  id: string;
  title: string;
  description: string;
  image?: string | null;
  images?: string[];
  projectId: string;
}

export interface TechStack {
  id: string;
  name: string;
  iconUrl?: string | null;
  projectId: string;
}

export interface ProjectClient {
  name: string;
  location?: string;
  phone?: string;
  logo?: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  image?: string | null;
  link?: string | null;
  github?: string | null;
  tags: string;
  category: string;
  featured: boolean;
  images: ProjectImage[];
  modules: ProjectModule[];
  techStack: TechStack[];
  client?: ProjectClient;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  level: number;
}

export interface Certificate {
  id: string;
  title: string;
  issuer: string;
  date?: string | null;
  image?: string | null;
  // "contain" shows the whole image (ID cards, wide badges) instead of cropping it to the sheet shape.
  imageFit?: "cover" | "contain";
  link?: string | null;
  description?: string;
  skills?: string[];
  subCerts?: {
    id: string;
    title: string;
    date?: string | null;
    link?: string | null;
    description?: string;
    image?: string | null;
  }[];
}

export interface Seminar {
  id: string;
  title: string;
  organization: string;
  date?: string | null;
  description?: string | null;
  image?: string | null;
  link?: string | null;
}
