import { Suspense } from "react";
import { ResetForm } from "@/components/AuthForms";
export default function Page() {
  return <><h1 className="mb-5 text-xl font-bold">Choose a new password</h1><Suspense><ResetForm /></Suspense></>;
}
