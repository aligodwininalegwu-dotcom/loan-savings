import type { Metadata, Viewport } from "next";
import { Figtree, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const display = Source_Serif_4({ subsets: ["latin"], variable: "--font-display" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Kratoss Vault: Savings & Loans",
  appleWebApp: { capable: true, title: "Kratoss Vault" },
  description: "Save with us. Once you hit ₦50,000 in verified savings, you can apply for a loan.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0f2340", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        {children}
      </body>
    </html>
  );
}
