import { Shell } from "@/components/Shell";
import { requireUser } from "@/lib/session";
import { AcceptPrivacy } from "@/components/Consent";
import { PRIVACY_VERSION } from "@/lib/privacy";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  return (
    <Shell
      name={`${u.firstName} ${u.lastName}`}
      links={[
        { href: "/dashboard", label: "Overview" },
        { href: "/dashboard/savings", label: "Savings" },
        { href: "/dashboard/withdraw", label: "Withdraw" },
        { href: "/dashboard/loans", label: "Loans" },
        { href: "/account/password", label: "Password" },
        ...(u.twoFactorEnabled ? [] : [{ href: "/account/security", label: "Enable 2FA" }]),
        ...(u.role === "ADMIN" ? [{ href: "/admin", label: "Admin" }] : []),
      ]}
    >
      {u.role === "USER" && u.privacyVersion !== PRIVACY_VERSION ? <AcceptPrivacy /> : children}
    </Shell>
  );
}
