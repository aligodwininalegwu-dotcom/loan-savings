import { db } from "@/lib/db";
import { naira } from "@/lib/config";
import { requireUser } from "@/lib/session";
import { ActionButton } from "@/components/ui";

export default async function Users() {
  const me = await requireUser({ admin: true });
  const users = await db.user.findMany({ where: { deletedAt: null }, include: { savingsAccount: true }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <div className="card overflow-x-auto">
      <h1 className="mb-3 text-lg font-bold">Users</h1>
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-slate-500"><tr><th className="py-1">Name</th><th>Email</th><th>Role</th><th>Savings</th><th>2FA</th><th></th></tr></thead>
        <tbody className="divide-y">
          {users.map((u) => (
            <tr key={u.id} className={u.isActive ? "" : "text-slate-400"}>
              <td className="py-2">{u.firstName} {u.lastName}</td><td>{u.email}</td><td>{u.role}</td>
              <td>{naira(u.savingsAccount?.balance.toString() ?? 0)}</td><td>{u.twoFactorEnabled ? "On" : "Off"}</td>
              <td>{u.id !== me.id && <ActionButton url={`/api/admin/users/${u.id}`} method="PATCH" body={{ isActive: !u.isActive }} confirm={u.isActive ? "Deactivate this user? They will be signed out." : "Reactivate this user?"}>{u.isActive ? "Deactivate" : "Activate"}</ActionButton>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
