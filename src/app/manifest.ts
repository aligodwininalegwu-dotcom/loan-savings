import type { MetadataRoute } from "next";

// Lets phones and computers install the site as an app. No offline cache on purpose: balances must always be fresh.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Kratoss Vault: Savings & Loans",
    short_name: "Kratoss Vault",
    description: "Save with us, then apply for a loan.",
    start_url: "/dashboard", // straight into the account; signed-out people are sent to sign in
    scope: "/",
    display: "standalone",
    background_color: "#0f2340",
    theme_color: "#0f2340",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
