import { Code, Server, Smartphone, Globe, Cpu, Layout, Database, Shield } from "lucide-react";

export const portfolioData = {
    bio: {
        name: "Erman Ace M. Cerujano",
        title: "CpE, SO2",
        tagline: "Results-driven Full Stack Developer & Product Manager — building complex ERP systems, CRM platforms, and healthcare applications from the ground up.",
        about: "I'm a Results-driven Full Stack Developer, System Analyst, and IT Operations Manager with a strong foundation in building complex enterprise resource planning (ERP) systems, CRM platforms, and healthcare applications. Graduating with a Bachelor of Science in Computer Engineering (Major in System and Network Administration) from Pangasinan State University, I am highly proficient in modern JavaScript frameworks like React, Vue, NextJS, and Node.js alongside robust PHP and MySQL architectures. I excel at managing the full software development lifecycle—from engineering intricate backend logic and database structures to deploying secure, scalable applications on Linux servers and VPS environments using Docker and cPanel.",
        email: "ermancerujano10@gmail.com",
        phone: "0928 700 2268",
        address: "Zone 4, Carmen West, Rosales, Pangasinan",
        socials: {
            github: "https://github.com/Xerman09",
            linkedin: "https://www.linkedin.com/in/erman-ace-cerujano-20105b1b4",
        }
    },
    skills: {
        frontend: ["HTML5", "CSS3", "JavaScript", "TypeScript", "jQuery", "React", "Vue", "NextJS", "Tailwind CSS", "Vite"],
        backend: ["PHP", "Laravel", "Node.js", "Express.js", "RESTful API", "Prisma", "Directus", "Springboot", "Java", "Python", "Backend Architecture"],
        database: ["MySQL", "PostgreSQL", "Supabase", "DBeaver", "phpMyAdmin", "Database Architecture", "Query Optimization"],
        devops: ["Docker", "Nginx", "PM2", "GitHub Actions", "Playwright", "Tailscale", "Cloudflare Tunnels", "Uptime Kuma", "Vercel", "Linux Servers", "XAMPP"],
        systems: ["ERP Systems", "HR/Payroll Automation", "Healthcare/DME Platforms", "CRM", "eLGU / GovTech & Civic Systems", "Supply Chain & Logistics", "Industrial IoT & Automation", "SaaS & FinTech"],
        server: ["Hostgator", "Hostinger", "cPanel", "Bluehost", "VPS"],
        mobile: ["React Native", "Expo", "Offline-First Architecture"],
        embedded: ["Raspberry Pi", "ESP32", "RS-485 / Modbus RTU", "RFID / NFC"],
    },
    roles: {
        web: {
            title: "Full Stack Developer",
            icon: Code,
            color: "emerald",
            skills: [
                { name: "Next.js", level: 95, icon: Globe },
                { name: "React", level: 95, icon: Layout },
                { name: "Vercel & Supabase", level: 90, icon: Globe },
                { name: "Node.js & Prisma", level: 92, icon: Database },
                { name: "PHP", level: 95, icon: Code },
            ],
            projects: [] as string[]
        },
        sysadmin: {
            title: "System Administrator",
            icon: Server,
            color: "violet",
            skills: [
                { name: "Linux Administration", level: 95, icon: Cpu },
                { name: "Docker", level: 90, icon: Server },
                { name: "VPS & cPanel", level: 92, icon: Shield },
                { name: "MySQL / PostgreSQL", level: 95, icon: Database },
                { name: "Cloud Infrastructure", level: 88, icon: Globe },
            ],
            projects: [] as string[]
        },
        mobile: {
            title: "Product Manager",
            icon: Smartphone,
            color: "rose",
            skills: [
                { name: "Product Strategy", level: 90, icon: Layout },
                { name: "Agile / Scrum", level: 92, icon: Cpu },
                { name: "ERP Design", level: 95, icon: Database },
                { name: "UX Architecture", level: 88, icon: Layout },
                { name: "Team Leadership", level: 94, icon: Shield },
            ],
            projects: [] as string[]
        }
    }
};
