import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 px-4 text-center">
      <Logo />
      <div className="card w-full">
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">We couldn&apos;t find that page.</p>
        <Link href="/" className="btn mt-5">Go to the home page</Link>
      </div>
    </main>
  );
}
