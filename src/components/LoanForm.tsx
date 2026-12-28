"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, Field, Msg } from "./ui";
import { ConsentBox, PrivacyLink } from "./Consent";

type G = { fullName: string; phone: string; email: string; relationship: string; address: string };
const blank: G = { fullName: "", phone: "", email: "", relationship: "", address: "" };

export function LoanForm() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [guarantors, setGuarantors] = useState<G[]>([{ ...blank }]);
  const [selfie, setSelfie] = useState<{ blob: Blob; url: string } | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setCamOn(false); };
  useEffect(() => stop, []);

  async function startCam() {
    setError("");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640, height: 480 } });
      setCamOn(true);
      setTimeout(() => { if (video.current) video.current.srcObject = stream.current; }, 0);
    } catch { setError("Camera access is needed for face verification. Allow it in your browser and try again."); }
  }

  function snap() {
    const v = video.current!;
    const c = document.createElement("canvas");
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    c.toBlob((blob) => { if (blob) { setSelfie({ blob, url: URL.createObjectURL(blob) }); stop(); } }, "image/jpeg", 0.92);
  }

  const setG = (i: number, k: keyof G, v: string) => setGuarantors((gs) => gs.map((g, j) => (j === i ? { ...g, [k]: v } : g)));

  return (
    <form
      className="space-y-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        if (!selfie) return setError("Please take a live selfie");
        const fd = new FormData(e.currentTarget);
        const data = {
          amountRequested: fd.get("amountRequested"), purpose: fd.get("purpose"), address: fd.get("address"),
          occupation: fd.get("occupation"), monthlyIncome: fd.get("monthlyIncome"), dateOfBirth: fd.get("dateOfBirth"), guarantors,
          consentFace: fd.get("consentFace") === "on", consentGuarantors: fd.get("consentGuarantors") === "on",
        };
        const body = new FormData();
        body.set("data", JSON.stringify(data));
        body.set("passport", fd.get("passport") as File);
        body.set("selfie", new File([selfie.blob], "selfie.jpg", { type: "image/jpeg" }));
        setBusy(true);
        try { await api("/api/loans", { method: "POST", body }); router.push("/dashboard/loans"); router.refresh(); }
        catch (err) { setError((err as Error).message); } finally { setBusy(false); }
      }}
    >
      <section className="card space-y-4">
        <h2 className="font-bold">Your details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Loan amount (₦)"><input name="amountRequested" type="number" min={10000} required className="input" /></Field>
          <Field label="Date of birth"><input name="dateOfBirth" type="date" required className="input" /></Field>
          <Field label="Occupation"><input name="occupation" required className="input" /></Field>
          <Field label="Monthly income (₦)"><input name="monthlyIncome" type="number" min={0} required className="input" /></Field>
        </div>
        <Field label="Home address"><input name="address" required className="input" /></Field>
        <Field label="Purpose of loan"><textarea name="purpose" required minLength={5} rows={3} className="input" /></Field>
      </section>

      <section className="card space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Guarantors</h2>
          {guarantors.length < 3 && <button type="button" className="btn-ghost" onClick={() => setGuarantors([...guarantors, { ...blank }])}>+ Add another</button>}
        </div>
        {guarantors.map((g, i) => (
          <div key={i} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
            <Field label="Full name"><input value={g.fullName} onChange={(e) => setG(i, "fullName", e.target.value)} required className="input" /></Field>
            <Field label="Phone"><input value={g.phone} onChange={(e) => setG(i, "phone", e.target.value)} required className="input" /></Field>
            <Field label="Email (optional)"><input type="email" value={g.email} onChange={(e) => setG(i, "email", e.target.value)} className="input" /></Field>
            <Field label="Relationship"><input value={g.relationship} onChange={(e) => setG(i, "relationship", e.target.value)} required className="input" /></Field>
            <div className="sm:col-span-2"><Field label="Address"><input value={g.address} onChange={(e) => setG(i, "address", e.target.value)} required className="input" /></Field></div>
            {i > 0 && <button type="button" className="btn-ghost sm:col-span-2" onClick={() => setGuarantors(guarantors.filter((_, j) => j !== i))}>Remove guarantor</button>}
          </div>
        ))}
      </section>

      <section className="card space-y-4">
        <h2 className="font-bold">Identity check</h2>
        <Field label="Passport photograph" hint="Close-up and front-facing, with your face filling a good part of the picture. JPG or PNG, max 4MB"><input name="passport" type="file" accept="image/jpeg,image/png" required className="input" /></Field>
        <div>
          <p className="label">Live selfie</p>
          <p className="mb-2 text-xs text-slate-500">Hold the camera close, face it directly, and be alone in the picture.</p>
          {camOn ? (
            <div className="space-y-2">
              <video ref={video} autoPlay playsInline muted className="w-full max-w-sm rounded-lg bg-black" />
              <button type="button" className="btn" onClick={snap}>Take photo</button>
            </div>
          ) : selfie ? (
            <div className="space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={selfie.url} alt="Your selfie" className="w-full max-w-sm rounded-lg" />
              <button type="button" className="btn-ghost" onClick={startCam}>Retake</button>
            </div>
          ) : (
            <button type="button" className="btn-ghost" onClick={startCam}>Open camera</button>
          )}
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">Your agreement</h2>
        <ConsentBox name="consentFace">I agree to my passport photograph and selfie being compared automatically to check my identity, and kept with my application, as the <PrivacyLink /> describes.</ConsentBox>
        <ConsentBox name="consentGuarantors">My guarantors have agreed to be named, and to my giving Kratoss Vault their details.</ConsentBox>
      </section>

      <Msg error={error} />
      <button className="btn w-full sm:w-auto" disabled={busy}>{busy ? "Verifying and submitting…" : "Submit application"}</button>
    </form>
  );
}
