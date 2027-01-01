import { Suspense } from "react";
import { VerifyEmailForm } from "@/components/AuthForms";
export default function Page() {
  return <><h1 className="mb-5 text-xl font-bold">Confirm your email</h1><Suspense><VerifyEmailForm /></Suspense></>;
}
