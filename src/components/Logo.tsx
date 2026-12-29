import Link from "next/link";

/** A vault dial: brass ring with four notches around the K. */
export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="0.5" y="0.5" width="39" height="39" rx="9" fill="#0f2340" stroke="#a67c2e" />
      <circle cx="20" cy="20" r="13.5" fill="none" stroke="#d9b86a" strokeWidth="1.6" />
      <path d="M20 4.5v4M20 31.5v4M4.5 20h4M31.5 20h4" stroke="#d9b86a" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 13.5v13M16 20.5l8-7M18.5 18.5L24.5 26.5" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-2.5 font-display text-xl font-bold ${light ? "text-white" : "text-slate-900"}`}>
      <LogoMark />
      Kratoss Vault
    </Link>
  );
}
