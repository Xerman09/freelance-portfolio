import Link from "next/link";
import NotFoundCharacter from "@/components/NotFoundCharacter";

export default function NotFound() {
  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 pt-28 md:pt-36 pb-16 min-h-[75vh] flex flex-col justify-between">
      <div>
        <p className="font-mono text-xs text-accent mb-4">ERROR 404</p>
        <h1 className="font-display text-4xl md:text-6xl leading-[1.02] max-w-3xl">
          There&apos;s nothing at this address.
        </h1>
        <p className="mt-6 text-lg text-slate-400 max-w-xl">
          The page may have moved, or the link was mistyped.
        </p>
        <div className="mt-8 flex flex-wrap gap-6">
          <Link href="/" className="ink-link">
            Home
          </Link>
          <Link href="/projects" className="ink-link">
            Work
          </Link>
          <Link href="/seminars" className="ink-link">
            Seminars
          </Link>
          <Link href="/certificates" className="ink-link">
            Certificates
          </Link>
          <Link href="/contact" className="ink-link">
            Contact
          </Link>
        </div>
      </div>

      <NotFoundCharacter />
    </div>
  );
}
