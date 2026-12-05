import Link from "next/link";
import { KeyRound } from "lucide-react";
import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { Logo } from "@/components/Logo";
import { requireUser } from "@/lib/session";

export default async function Password() {
  const u = await requireUser();
  const home = u.role === "ADMIN" ? "/admin" : "/dashboard";
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <div className="mb-6 text-center"><Logo href={home} /></div>
      <div className="glass space-y-4 p-7">
        <h1 className="flex items-center gap-2 text-2xl font-bold"><KeyRound className="text-brand-500" /> Change password</h1>
        <ChangePasswordForm />
        <p className="text-center text-sm"><Link href={home} className="text-brand-500 underline">Back to my account</Link></p>
      </div>
    </main>
  );
}
