import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/Logo";
import { TwoFactorSetup } from "@/components/TwoFactorSetup";
import { getSession } from "@/lib/session";

// Reachable by admins who haven't enrolled yet (they're blocked from /admin until they do).
export default async function Security() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.user.twoFactorEnabled && !s.twoFactorPassed) redirect("/login/2fa");
  const u = s.user;
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <div className="mb-6 text-center"><Logo href={u.role === "ADMIN" ? "/admin" : "/dashboard"} /></div>
      <div className="glass space-y-4 p-7">
        <h1 className="flex items-center gap-2 text-2xl font-bold"><ShieldCheck className="text-brand-500" /> Two-factor login</h1>
        {u.role === "ADMIN" && !u.twoFactorEnabled && (
          <p className="rounded-xl bg-gold-400/15 px-3.5 py-2.5 text-sm text-gold-400 ring-1 ring-inset ring-gold-400/30">Admin accounts must use 2FA. Set it up to continue.</p>
        )}
        {u.twoFactorEnabled ? <p className="text-sm text-brand-500">2FA is turned on for your account.</p> : <TwoFactorSetup role={u.role} />}
      </div>
    </main>
  );
}
