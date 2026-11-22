import type { Config } from "tailwindcss";

// The "slate" scale is deliberately INVERTED so every existing text-slate-* / bg-slate-* / border-slate-*
// in the app reads correctly on the dark glass theme (900 = near white text, 50 = deepest background).
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        slate: {
          50: "#0a0f18", 100: "#111826", 200: "#1b2433", 300: "#2c3748", 400: "#76839a",
          500: "#97a3b8", 600: "#b3bdcd", 700: "#cdd5e1", 800: "#e4e9f0", 900: "#f4f7fa",
        },
        brand: { 50: "#0d3b33", 100: "#14574a", 500: "#2df2b1", 600: "#19d99a", 700: "#2df2b1", 900: "#04201a" },
        gold: { 400: "#ffc857", 500: "#ffb627" },
        coral: { 400: "#ff6b8b", 500: "#ff4d73" },
        violet: { 400: "#7c6cff", 500: "#6455f0" },
      },
      fontFamily: {
        display: ["var(--font-display)", "ui-sans-serif", "system-ui"],
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui"],
      },
      keyframes: {
        drift1: { "0%,100%": { transform: "translate3d(0,0,0) scale(1)" }, "50%": { transform: "translate3d(8vw,6vh,0) scale(1.15)" } },
        drift2: { "0%,100%": { transform: "translate3d(0,0,0) scale(1.1)" }, "50%": { transform: "translate3d(-10vw,-5vh,0) scale(0.95)" } },
        drift3: { "0%,100%": { transform: "translate3d(0,0,0) scale(1)" }, "50%": { transform: "translate3d(-6vw,8vh,0) scale(1.2)" } },
        sheen: { "0%": { transform: "translateX(-120%)" }, "100%": { transform: "translateX(220%)" } },
      },
      animation: {
        drift1: "drift1 26s ease-in-out infinite",
        drift2: "drift2 32s ease-in-out infinite",
        drift3: "drift3 38s ease-in-out infinite",
        sheen: "sheen 1.1s ease-in-out",
      },
    },
  },
  plugins: [],
};
export default config;
