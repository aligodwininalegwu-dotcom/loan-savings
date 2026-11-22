import { db } from "@/lib/db";

export default async function Audit() {
  const logs = await db.auditLog.findMany({ include: { user: { select: { email: true } } }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <div className="card overflow-x-auto">
      <h1 className="mb-3 text-lg font-bold">Audit log (latest 200)</h1>
      <table className="w-full text-left text-xs">
        <thead className="text-slate-500"><tr><th className="py-1">When</th><th>User</th><th>Action</th><th>Entity</th><th>IP</th></tr></thead>
        <tbody className="divide-y">
          {logs.map((l) => (
            <tr key={l.id}><td className="py-1.5">{l.createdAt.toLocaleString("en-NG")}</td><td>{l.user?.email ?? "-"}</td><td className="font-mono">{l.action}</td><td>{l.entityType ?? ""} {l.entityId?.slice(0, 8) ?? ""}</td><td>{l.ipAddress}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
