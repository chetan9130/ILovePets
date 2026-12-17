
import type { Config } from "tailwindcss";
import { fontFamily } from "tailwindcss/defaultTheme";
import plugin from "tailwindcss/plugin";

/* ILovePets brand red scale (primary #ED0027 = 600).
   The blue / sky / cyan / indigo palettes are remapped to it so every
   existing page picks up the ILovePets theme without per-file rewrites. */
const brand = {
  50: "#FFF1F2",
  100: "#FFE0E3",
  200: "#FFC5CB",
  300: "#FF9AA5",
  400: "#FF5F70",
  500: "#F72D43",
  600: "#ED0027",
  700: "#C8001F",
  800: "#A5031E",
  900: "#880920",
  950: "#4C000C",
};

const config = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // ILovePets brand palette
        brand: { ...brand, DEFAULT: "#ED0027" },
        ink: "#141414",
        cream: "#F9F6EE",
        canvas: "#F5F5F3",
        utility: "#EDF2F4",
        line: "#E8E8E8",
        cta: { DEFAULT: "#FFD05C", foreground: "#252016" },
        blue: brand,
        sky: brand,
        cyan: brand,
        indigo: brand,
        // Legacy class names, now pointing at the ILovePets palette
        "osc-blue": "#ED0027",
        "osc-pale-blue": "#FFF1F2",
        "osc-cyan": "#F72D43",
        "osc-slate": "#141414",
        "osc-dark-gray": "#333333",
      },
      borderRadius: {
        "3xl": "16px",
        "2xl": "12px",
        xl: "10px",
        lg: "8px",
        md: "7px",
        sm: "5px",
      },
      fontFamily: {
        sans: ["Barlow", "Arial", ...fontFamily.sans],
        display: ["'Barlow Condensed'", "Barlow", "sans-serif"],
        sora: ["'Barlow Condensed'", "Barlow", "sans-serif"],
        nunito: ["Barlow", "sans-serif"],
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        },
        "fade-in-right": {
          "0%": { opacity: "0", transform: "translateX(20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" }
        },
        "float": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" }
        }
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.5s ease-out forwards",
        "fade-in-right": "fade-in-right 0.5s ease-out forwards",
        "float": "float 6s ease-in-out infinite",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    require("@tailwindcss/typography"),
    plugin(function({ addUtilities }) {
      addUtilities({
        ".animated-element": {
          opacity: "0"
        }
      });
    }),
  ],
  
} satisfies Config

export default config;
