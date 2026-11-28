declare module "*.css";

// Minimal typing for the parts of nodemailer used in lib/mail.ts.
declare module "nodemailer" {
  const nodemailer: {
    createTransport(options: Record<string, unknown>): {
      sendMail(message: { from: string; to: string; subject: string; html: string }): Promise<unknown>;
    };
  };
  export default nodemailer;
}
