import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1200px",
      },
    },
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0F1A2E",
          950: "#080D18",
          900: "#0B1220",
          800: "#0F1A2E",
          700: "#1A2332",
          600: "#243046",
          500: "#334158",
        },
        orange: {
          DEFAULT: "#F15A29",
          light: "#EB6B3B",
          dark: "#D14A1F",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          muted: "#F6F7F9",
          border: "#E6E8EC",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      borderRadius: {
        card: "16px",
        btn: "12px",
      },
      boxShadow: {
        soft: "0 1px 2px 0 rgba(15, 26, 46, 0.04), 0 8px 24px -8px rgba(15, 26, 46, 0.08)",
        softLg: "0 4px 12px 0 rgba(15, 26, 46, 0.05), 0 24px 48px -12px rgba(15, 26, 46, 0.14)",
      },
      backgroundImage: {
        "dot-grid":
          "radial-gradient(circle, rgba(26,35,50,0.14) 1px, transparent 1px)",
        "dot-grid-dark":
          "radial-gradient(circle, rgba(255,255,255,0.10) 1px, transparent 1px)",
      },
      backgroundSize: {
        "dot-sm": "22px 22px",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s ease-out forwards",
      },
    },
  },
  plugins: [],
};
export default config;
