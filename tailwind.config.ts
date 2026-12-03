import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        text: "#0a0118",
        background: "#f8f5ff",
        foreground: "#0a0118",
        primary: {
          DEFAULT: "#5110f4",
          foreground: "#FFFFFF",
          hover: "#4209cf",
          dark: "#250678",
        },
        secondary: {
          DEFAULT: "#f9a380",
          foreground: "#0a0118",
          hover: "#f58c61",
        },
        accent: {
          DEFAULT: "#f7de50",
          foreground: "#0a0118",
          hover: "#f2d227",
        },
        success: {
          DEFAULT: "#16A34A",
          foreground: "#FFFFFF",
        },
        destructive: {
          DEFAULT: "#DC2626",
          foreground: "#FFFFFF",
        },
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#0a0118",
        },
        muted: {
          DEFAULT: "#f1ebff",
          foreground: "#52456b",
        },
        border: "#e2d9f8",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "Fira Code", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
