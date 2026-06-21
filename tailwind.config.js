/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        brand: {
          DEFAULT: '#0F2A3A',
          light: '#1A3F56',
          dark: '#081A25',
        },
        accent: {
          DEFAULT: '#E8833A',
          hover: '#D16E27',
          soft: '#FDE9D4',
        },
        furniture: '#4ECDC4',
        bearing: '#FF6B6B',
        opening: '#45B7D1',
        dimension: '#9CABAB',
        grid: '#F5F5F5',
        panel: '#FFFFFF',
        stroke: '#E5E7EB',
      },
      fontFamily: {
        sans: ['"Noto Sans SC"', '"思源黑体"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'selected': '0 0 0 4px rgba(232,131,58,0.35)',
        'panel': '0 2px 16px rgba(15,42,58,0.08)',
        'floating': '0 8px 32px rgba(15,42,58,0.12)',
      },
      backgroundImage: {
        'bearing-gradient': 'linear-gradient(45deg, #FF6B6B 25%, #FFB3B3 25%, #FFB3B3 50%, #FF6B6B 50%, #FF6B6B 75%, #FFB3B3 75%, #FFB3B3)',
      },
      backgroundSize: {
        'bearing-pattern': '16px 16px',
      },
    },
  },
  plugins: [],
};
