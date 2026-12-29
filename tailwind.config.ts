import type { Config } from "tailwindcss";

// "Vault" bank theme: deep navy, white paper, brass hardware, and green only for money.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        slate: {
          50: "#f5f7fa", 100: "#eef1f6", 200: "#e2e7ef", 300: "#cbd3df", 400: "#8792a5",
          500: "#5f6b80", 600: "#475267", 700: "#333d52", 800: "#1f2940", 900: "#101a30",
        },
        navy: { 700: "#17325c", 800: "#0f2340", 900: "#0a1930" },
        brass: { 200: "#ead9ac", 300: "#d9b86a", 500: "#a67c2e", 700: "#7a5a1c" },
        brand: { 50: "#e9f4ee", 100: "#cfe8da", 500: "#12704a", 600: "#0e5c3c", 700: "#17325c", 900: "#ffffff" },
        gold: { 400: "#8a6410", 500: "#a67c2e" },
        coral: { 400: "#b3261e", 500: "#a02019" },
      },
      fontFamily: {
        display: ["var(--font-display)", "ui-serif", "Georgia", "serif"],
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui"],
      },
    },
  },
  plugins: [],
};
export default config;
