import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { config } from "@/lib/config";
import { PRIVACY_DATE } from "@/lib/privacy";

export const metadata: Metadata = { title: "Privacy notice: Kratoss Vault" };
export const dynamic = "force-dynamic"; // the contact address comes from the environment

// Everything stated here must stay true of the code. Update it (and PRIVACY_VERSION) when data handling changes.
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-slate-700">{children}</div>
    </section>
  );
}

const list = "list-disc space-y-1 pl-5";

export default function Privacy() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Logo />
      <div className="glass mt-6 space-y-7 p-6 sm:p-9">
        <div>
          <h1 className="text-3xl font-bold">Privacy notice</h1>
          <p className="mt-1 text-sm text-slate-500">Last updated {PRIVACY_DATE}</p>
          <p className="mt-3 text-sm text-slate-700">This explains what Kratoss Vault collects about you, why, and what you can do about it.</p>
        </div>

        <Section title="What we collect">
          <ul className={list}>
            <li><b>Your account:</b> name, email address, phone number and password. We store your password only in scrambled (hashed) form.</li>
            <li><b>Savings:</b> amounts you deposit, the receipts you upload, and the bank details you give us when you ask to withdraw.</li>
            <li><b>Loan applications:</b> date of birth, home address, occupation, monthly income, purpose of the loan, your passport photograph, a live selfie and the result of comparing them.</li>
            <li><b>Sureties:</b> each surety&apos;s name, phone number, address, relationship to you and, if you give it, email address.</li>
            <li><b>Repayments:</b> amounts, dates, receipts and references.</li>
            <li><b>Security records:</b> sign-ins and important actions, with the time, IP address and browser used.</li>
          </ul>
        </Section>

        <Section title="Why we use it">
          <ul className={list}>
            <li>To open and run your account and keep an accurate record of your money.</li>
            <li>To decide on loan applications, pay out loans and collect repayments.</li>
            <li>To check that the person applying for a loan is the person in the passport photograph.</li>
            <li>To protect accounts against fraud, and to meet legal obligations.</li>
            <li>To send you messages about your account, such as password resets and withdrawal updates.</li>
            <li>If you haven&apos;t started saving, to send you a reminder about once a week. Every reminder has a link to stop them.</li>
          </ul>
        </Section>

        <Section title="Your photographs and the face check">
          <p>When you apply for a loan, software compares the face in your passport photograph with your live selfie. It runs on the servers that run this website; your photographs are not sent to a separate face-recognition company. If the check fails, the photographs from that attempt are deleted. If it passes, they are kept with your application so our staff can look at them before deciding.</p>
          <p>The automatic check does not approve loans. A person makes that decision.</p>
        </Section>

        <Section title="Who can see it">
          <ul className={list}>
            <li>Our authorised staff.</li>
            <li>Companies that run the service for us: Vercel (website hosting), Neon (database) and Google (sending email).</li>
            <li>Authorities, where the law requires it.</li>
          </ul>
          <p>We do not sell your information. Our website and database providers store it on servers outside Nigeria, including in the United States.</p>
        </Section>

        <Section title="How long we keep it">
          <p>We keep your information while your account is open and for as long afterwards as we need it for financial records, disputes and legal duties. You can ask us what we hold and ask for it to be deleted.</p>
        </Section>

        <Section title="Cookies">
          <p>We use one cookie to keep you signed in. We do not use advertising or tracking cookies.</p>
        </Section>

        <Section title="Your rights">
          <p>Under the Nigeria Data Protection Act 2023 you can ask to see your information, correct it, delete it, receive a copy, object to or limit its use, and withdraw your consent. Some records may have to be kept where the law requires it or while money is still owed. Withdrawing consent for the face check means we cannot process a new loan application online.</p>
          <p>You can also complain to the Nigeria Data Protection Commission.</p>
        </Section>

        <Section title="Contact us">
          {config.contactEmail ? (
            <p>Write to <a className="text-brand-500 underline" href={`mailto:${config.contactEmail}`}>{config.contactEmail}</a>.</p>
          ) : (
            <p>Contact the Kratoss Vault team directly with any question or request about your information.</p>
          )}
        </Section>

        <p className="text-sm"><Link href="/" className="text-brand-500 underline">Back to home</Link></p>
      </div>
    </main>
  );
}
