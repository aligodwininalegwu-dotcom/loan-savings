import Link from "next/link";

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2df2b1" />
          <stop offset="1" stopColor="#7c6cff" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#lg)" />
      <path d="M12 26c3 3.5 13 3.5 16-1.5 1.8-3-1-5.6-5-6.4-3.6-.7-6-1.9-5.2-4.3C18.8 10.8 25 10.5 28 13.5" fill="none" stroke="#04201a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 font-display text-xl font-bold text-slate-900">
      <LogoMark />
      TrustSave
    </Link>
  );
}
