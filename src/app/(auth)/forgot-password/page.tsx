import { ForgotForm } from "@/components/AuthForms";
export default function Page() {
  return <><h1 className="mb-1 text-xl font-bold">Forgot password</h1><p className="mb-5 text-sm text-slate-500">We'll email you a link to choose a new one.</p><ForgotForm /></>;
}
