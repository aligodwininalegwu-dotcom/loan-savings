import { TwoFactorLoginForm } from "@/components/AuthForms";
export default function Page() {
  return <><h1 className="mb-1 text-xl font-bold">Two-factor check</h1><p className="mb-5 text-sm text-slate-500">Open your authenticator app and enter the current code.</p><TwoFactorLoginForm /></>;
}
