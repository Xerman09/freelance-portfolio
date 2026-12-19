export interface ManagedSite {
  host: string;
  purpose: string;
  kind: "Public website" | "Sign-in system";
  about: string;
  platform: string;
  // The company the site is hosted with, from its nameservers and the network its server sits on
  hosting: string;
  runtime?: string;
  project?: { href: string; label: string };
}

export interface ManagedOrg {
  slug: string;
  name: string;
  about: string;
  sites: ManagedSite[];
}

// Details come from what each site shows publicly. Leave out IP addresses and software versions.
export const managedOrgs: ManagedOrg[] = [
  {
    slug: "dm3-servers",
    name: "DM3 System",
    about: "A healthcare and durable medical equipment platform, split across a public website and three sign-in systems.",
    sites: [
      {
        host: "dm3system.com",
        purpose: "Public website and product tour",
        kind: "Public website",
        about: "The marketing site that introduces the DM3 platform and its modules, and leads visitors to sign in.",
        hosting: "Hostinger",
        platform: "Hostinger hPanel",
        project: { href: "/projects/dm3-system", label: "DM3 System Landing Page" },
      },
      {
        host: "dm3.dm3system.com",
        purpose: "DM3 healthcare and DME platform",
        kind: "Sign-in system",
        about: "The main application, covering patients, doctors, deliveries, insurance claims and service work orders.",
        hosting: "Hostinger",
        platform: "Hostinger hPanel",
        runtime: "PHP",
        project: { href: "/projects/dm3-app", label: "DM3 Durable Medical Equipment Management System" },
      },
      {
        host: "drv.dm3system.com",
        purpose: "DRV delivery system",
        kind: "Sign-in system",
        about: "Delivery logistics for medical equipment: assigned routes, patient drop-offs, digital signatures and dispatch tracking.",
        hosting: "Hostinger",
        platform: "Hostinger hPanel",
        runtime: "PHP",
      },
      {
        host: "inv.dm3system.com",
        purpose: "INV system",
        kind: "Sign-in system",
        about: "A durable medical equipment system on its own subdomain, with its own account sign-in.",
        hosting: "Hostinger",
        platform: "Hostinger hPanel",
        runtime: "PHP",
      },
    ],
  },
  {
    slug: "lintech",
    name: "Lintech Corp Innovations",
    about: "A technology and operations company, with its public website and an internal sign-in system on the same domain.",
    sites: [
      {
        host: "lintech.pro",
        purpose: "Company website",
        kind: "Public website",
        about: "Presents the company's custom software, web development, digital marketing and virtual assistant services.",
        hosting: "Hostinger",
        platform: "Hostinger hPanel",
      },
      {
        host: "time.lintech.pro",
        purpose: "Time in and time out system",
        kind: "Sign-in system",
        about: "Staff time in and time out, reached through an account sign-in on its own subdomain.",
        hosting: "Hostinger",
        platform: "Hostinger hPanel",
        runtime: "PHP",
      },
    ],
  },
  {
    slug: "usintellix",
    name: "Usintellix",
    about: "Runs its workforce time tracking on a dedicated subdomain.",
    sites: [
      {
        host: "time.usintellix.com",
        purpose: "Time in and time out system",
        kind: "Sign-in system",
        about: "Click in usintellix, an application for employee shifts, attendance tracking and workforce management.",
        hosting: "Bluehost",
        platform: "Apache",
        runtime: "PHP",
      },
    ],
  },
  {
    slug: "fis-ea",
    name: "FIS-EA",
    about: "Runs its workforce time tracking on a dedicated subdomain.",
    sites: [
      {
        host: "time.fis-ea.com",
        purpose: "Time in and time out system",
        kind: "Sign-in system",
        about: "The same Click in usintellix application, deployed separately on a different web server.",
        hosting: "WHG Hosting",
        platform: "LiteSpeed",
        runtime: "PHP",
      },
    ],
  },
  {
    slug: "peza-marketplace",
    name: "PEZA Marketplace",
    about: "A B2B digital marketplace portal hosted on a dedicated subdomain and managed through cPanel.",
    sites: [
      {
        host: "ptc.pezamarketplace.com",
        purpose: "PEZA Marketplace PTC portal",
        kind: "Public website",
        about: "Subdomain deployment for the PEZA Marketplace platform, managed server-side on hosting.com via cPanel.",
        hosting: "hosting.com",
        platform: "cPanel",
      },
    ],
  },
];

export const managedSites = managedOrgs.flatMap((org) => org.sites);
