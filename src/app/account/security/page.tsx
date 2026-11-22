import { redirect } from "next/navigation";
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
      <div className="card space-y-4">
        <h1 className="text-xl font-bold">Two-factor authentication</h1>
        {u.role === "ADMIN" && !u.twoFactorEnabled && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Admin accounts must use 2FA. Set it up to continue.</p>}
        {u.twoFactorEnabled ? <p className="text-sm text-green-700">2FA is enabled on your account.</p> : <TwoFactorSetup role={u.role} />}
      </div>
    </main>
  );
}
