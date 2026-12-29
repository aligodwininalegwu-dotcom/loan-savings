import { Logo } from "@/components/Logo";
import { UnsubscribeButtons } from "@/components/UnsubscribeButtons";

export default async function Unsubscribe({ searchParams }: { searchParams: Promise<{ u?: string; s?: string }> }) {
  const { u, s } = await searchParams;
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <div className="mb-6 text-center"><Logo /></div>
      <div className="glass space-y-4 p-7">
        <h1 className="text-2xl font-bold">Savings reminders</h1>
        {typeof u === "string" && typeof s === "string" ? <UnsubscribeButtons u={u} s={s} /> : <p className="text-sm text-slate-600">Open this page from the link at the bottom of a reminder email.</p>}
      </div>
    </main>
  );
}
