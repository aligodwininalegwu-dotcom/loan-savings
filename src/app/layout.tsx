import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "TrustSave – Savings & Loans", description: "Save with us, borrow when you need to." };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
