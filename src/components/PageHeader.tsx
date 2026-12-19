import Link from "next/link";

// Opening block shared by inner pages: optional breadcrumb, serif title, short intro.
export default function PageHeader({
  title,
  intro,
  back,
  meta,
}: {
  title: React.ReactNode;
  intro?: React.ReactNode;
  back?: { href: string; label: string };
  meta?: React.ReactNode;
}) {
  return (
    <header className="mb-14 max-w-3xl">
      {back && (
        <Link href={back.href} className="rise inline-block font-mono text-xs text-slate-500 hover:text-foreground">
          ← {back.label}
        </Link>
      )}
      {meta && <p className={`rise font-mono text-xs text-slate-500 ${back ? "mt-8" : ""} mb-4`} style={{ animationDelay: "40ms" }}>{meta}</p>}
      <h1 className={`rise font-display text-4xl md:text-6xl leading-[1.02] ${back && !meta ? "mt-8" : ""}`} style={{ animationDelay: "80ms" }}>
        {title}
      </h1>
      {intro && <div className="rise mt-6 text-lg text-slate-400 leading-relaxed" style={{ animationDelay: "140ms" }}>{intro}</div>}
    </header>
  );
}
