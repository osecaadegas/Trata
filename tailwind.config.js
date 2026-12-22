/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ...{
          base: "#0c1222",
          main: "#0f172a",
          card: "#1a2332",
          elevated: "#1e293b",
          input: "#162032",
          surface: "#243044",
          line: "#2a3a4e",
          "line-subtle": "#1f3044",
          "line-strong": "#3b5068",
          accent: "#7cfa27",
          "accent-hover": "#6de01f",
          "accent-deep": "#57b318",
          "accent-dark": "#448a14",
          "accent-darker": "#376d14",
          "accent-soft": "#f0fde4",
          "accent-mist": "#ddfbbb",
          teal: { DEFAULT: "#14b8a6" },
          "teal-deep": "#0d9488",
          t1: "#f1f5f9",
          t2: "#cbd5e1",
          t3: "#94a3b8",
          t4: "#64748b",
          t5: "#475569",
          danger: "#ef4444",
          warn: "#f59e0b",
          info: "#3b82f6",
          violet: { DEFAULT: "#a855f7" },
        },
        "green-accent": "#7cfa27",
        // Override emerald with custom green #7cfa27
        emerald: {
          50: "#f0fde4",
          100: "#ddfbbb",
          200: "#c2f788",
          300: "#a3f254",
          400: "#7cfa27", // Your custom color
          500: "#6de01f", // Main brand color (slightly darker)
          600: "#57b318",
          700: "#448a14",
          800: "#376d14",
          900: "#2f5c14",
          950: "#163306",
        },
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
