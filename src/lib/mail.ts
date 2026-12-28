import nodemailer from "nodemailer";

/**
 * Sends an email using whichever provider is configured:
 *  1. SMTP (SMTP_USER + SMTP_PASS). Defaults to Gmail; use a Google "app password", no domain needed.
 *  2. Resend (RESEND_API_KEY). Needs a verified domain to reach customers.
 *  3. Neither: printed to the console in development only.
 *
 * Never throws: a mail problem must not change what the visitor sees (that would reveal which
 * emails have accounts). Failures are logged without the message body, which can hold reset links.
 */
export async function sendMail(to: string, subject: string, html: string) {
  try {
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS?.replace(/\s+/g, ""); // Google shows app passwords with spaces
    if (user && pass) {
      const port = Number(process.env.SMTP_PORT || 465);
      const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port,
        secure: port === 465,
        auth: { user, pass },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      });
      await transport.sendMail({ from: process.env.EMAIL_FROM?.trim() || `Kratoss Vault <${user}>`, to, subject, html });
      return;
    }

    const key = process.env.RESEND_API_KEY;
    if (key) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html }),
      });
      if (!res.ok) console.error("[mail] send failed with status", res.status);
      return;
    }

    if (process.env.NODE_ENV === "production") {
      console.error("[mail] no email provider configured, message not sent");
    } else {
      console.log(`\n[mail:dev] To: ${to}\nSubject: ${subject}\n${html.replace(/<[^>]+>/g, " ")}\n`);
    }
  } catch (e) {
    console.error("[mail] send failed:", (e as Error).message);
  }
}
