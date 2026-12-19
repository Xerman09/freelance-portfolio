import { cn } from "@/lib/utils";
import type { Certificate } from "@/data/types";

// The certificate as a sheet of paper. With no scan on file, a framed tile with the issuer stands in.
export default function CertificatePreview({
  certificate,
  alt = "",
  className,
}: {
  certificate: Certificate;
  alt?: string;
  className?: string;
}) {
  if (certificate.image) {
    const contain = certificate.imageFit === "contain";
    return (
      <div className={cn("aspect-[22/17] overflow-hidden border border-rule", contain ? "bg-surface p-3" : "cert-paper bg-white", className)}>
        <img
          src={certificate.image}
          alt={alt}
          loading="lazy"
          className={cn(
            "w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]",
            contain ? "object-contain" : "object-cover"
          )}
        />
      </div>
    );
  }

  return (
    <div className={cn("aspect-[22/17] p-2.5 bg-surface border border-rule", className)}>
      <div className="flex h-full flex-col items-center justify-center gap-2 border border-rule px-4 text-center transition-colors duration-300 group-hover:border-accent/60">
        <span aria-hidden className="text-4xl font-semibold text-accent">{certificate.issuer.charAt(0)}</span>
        <span className="text-sm text-slate-400">{certificate.issuer}</span>
      </div>
    </div>
  );
}
