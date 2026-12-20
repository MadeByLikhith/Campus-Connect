/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        campus: {
          black: "#0A0A0A",
          white: "#FFFFFF",
          blue: "#4F78FF",
          yellow: "#FFC83D",
          purple: "#A855F7",
          green: "#22C55E",
          red: "#EF4444",
          "light-blue": "#EEF3FF",
          "light-purple": "#F4ECFF",
          "light-yellow": "#FFF7D6",
          "light-green": "#EDFCF2",
          gray: {
            50: "#F9FAFB",
            100: "#F3F4F6",
            200: "#E5E7EB",
            300: "#D1D5DB",
            400: "#9CA3AF",
            500: "#6B7280",
            600: "#4B5563",
            700: "#374151",
            800: "#1F2937",
            900: "#111827",
          }
        }
      },
      boxShadow: {
        'retro': '4px 4px 0px #0A0A0A',
        'retro-sm': '2px 2px 0px #0A0A0A',
        'retro-md': '3px 3px 0px #0A0A0A',
        'retro-lg': '6px 6px 0px #0A0A0A',
        'retro-xl': '8px 8px 0px #0A0A0A',
        'retro-hover': '5px 5px 0px #0A0A0A',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      animation: {
        'marquee': 'marquee 25s linear infinite',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        }
      }
    },
  },
  plugins: [],
}
