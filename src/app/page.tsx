import Link from "next/link";
import { config } from "@/lib/config";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-4xl font-extrabold text-brand-700">TrustSave</h1>
      <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">
        Save with us. Once you have at least ₦{config.minSavingsForLoan.toLocaleString()} in verified savings, you can apply for a loan.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/register" className="btn">Get started</Link>
        <Link href="/login" className="btn-ghost">Sign in</Link>
      </div>
    </main>
  );
}
