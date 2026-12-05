import { Shell } from "@/components/Shell";
import { requireUser } from "@/lib/session";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await requireUser({ admin: true });
  return (
    <Shell
      name={`Admin · ${u.firstName}`}
      links={[
        { href: "/admin", label: "Review queue" },
        { href: "/admin/loans", label: "Loans & repayments" },
        { href: "/admin/withdrawals", label: "Withdrawals" },
        { href: "/admin/company", label: "Company account" },
        { href: "/admin/users", label: "Users" },
        { href: "/admin/transactions", label: "History" },
        { href: "/admin/audit", label: "Audit log" },
        { href: "/account/password", label: "Password" },
      ]}
    >
      {children}
    </Shell>
  );
}
