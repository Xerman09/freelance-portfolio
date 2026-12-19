"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/Logo";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import { useState, useSyncExternalStore } from "react";

const navItems = [
    { href: "/projects", label: "Work" },
    { href: "/iot", label: "IoT" },
    { href: "/bettergov", label: "BetterGov" },
    { href: "/github", label: "GitHub" },
    { href: "/seminars", label: "Seminars" },
    { href: "/certificates", label: "Certificates" },
    { href: "/contact", label: "Contact" },
];

function ThemeToggle() {
    const { resolvedTheme, setTheme } = useTheme();
    // Avoid hydration mismatch — true only on the client
    const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
    if (!mounted) return <span className="w-10" />;

    const isDark = resolvedTheme === "dark";

    return (
        <button
            id="theme-toggle"
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-2 font-mono text-xs text-slate-400 hover:text-foreground transition-colors cursor-pointer"
        >
            {isDark ? "Light" : "Dark"}
        </button>
    );
}

export default function Navbar() {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);

    if (pathname?.startsWith("/admin")) return null;

    const isActive = (href: string) => pathname?.startsWith(href);

    return (
        <nav className="fixed top-0 inset-x-0 z-[60] bg-background/95 backdrop-blur-sm border-b border-rule">
            <div className="max-w-6xl mx-auto px-5 md:px-8 h-14 flex items-center justify-between gap-4 lg:gap-6">
                <Link href="/" className="flex items-center gap-2.5 min-w-0">
                    <Logo className="logo-trace w-8 h-8 shrink-0 text-accent" />
                    <span className="font-semibold text-sm tracking-tight text-foreground truncate">Erman Ace Cerujano</span>
                </Link>

                <div className="hidden md:flex items-center gap-4 lg:gap-7 shrink-0">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={isActive(item.href) ? "page" : undefined}
                            className={cn(
                                "nav-link text-sm transition-colors",
                                isActive(item.href)
                                    ? "text-foreground"
                                    : "text-slate-500 hover:text-foreground"
                            )}
                        >
                            {item.label}
                        </Link>
                    ))}
                    <span className="w-px h-4 bg-rule" />
                    <ThemeToggle />
                </div>

                <div className="flex md:hidden items-center gap-2">
                    <ThemeToggle />
                    <button
                        type="button"
                        onClick={() => setOpen(!open)}
                        aria-expanded={open}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-2 font-mono text-xs text-foreground cursor-pointer"
                    >
                        {open ? "Close" : "Menu"}
                    </button>
                </div>
            </div>

            <span aria-hidden className="scroll-progress" />

            {open && (
                <div className="md:hidden border-t border-rule px-5 py-4">
                    <ul className="space-y-3">
                        {navItems.map((item, i) => (
                            <li key={item.href} className="rise" style={{ animationDelay: `${i * 60}ms` }}>
                                <Link
                                    href={item.href}
                                    onClick={() => setOpen(false)}
                                    className={cn(
                                        "text-xl font-medium",
                                        isActive(item.href) ? "text-accent" : "text-foreground"
                                    )}
                                >
                                    {item.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </nav>
    );
}
