import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: "#050505",
          900: "#09090B",
          850: "#0E0E11",
          800: "#121214",
        },
        pure: {
          white: "#FFFFFF",
          black: "#000000",
        },
        bone: {
          DEFAULT: "#E4E4E7",
          muted: "#A1A1AA",
          faint: "#858997",
        },
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Display"',
          '"Segoe UI"',
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        mono: [
          '"SF Mono"',
          '"JetBrains Mono"',
          "Menlo",
          "Consolas",
          "monospace",
        ],
        serif: [
          '"Iowan Old Style"',
          '"Palatino Linotype"',
          "Palatino",
          '"Times New Roman"',
          "serif",
        ],
      },
      boxShadow: {
        glow: "0 0 60px rgba(255,255,255,0.08)",
        "glow-strong": "0 0 120px rgba(255,255,255,0.16)",
        inset: "inset 0 1px 0 rgba(255,255,255,0.08)",
      },
      animation: {
        marquee: "marquee 35s linear infinite",
        "marquee-slow": "marquee 55s linear infinite",
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        shimmer: "shimmer 3s linear infinite",
        float: "float 8s ease-in-out infinite",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
      },
      backgroundImage: {
        "radial-fade":
          "radial-gradient(ellipse at top, rgba(255,255,255,0.09), transparent 60%)",
        "radial-soft":
          "radial-gradient(ellipse at center, rgba(255,255,255,0.05), transparent 70%)",
      },
    },
  },
  plugins: [],
};

export default config;
