/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // Enables toggleable dark mode via 'dark' class
  theme: {
    extend: {
      colors: {
        darkBg: '#0A0A0B',
        darkCard: '#121214',
        darkBorder: '#27272A',
        lightBg: '#F9FAFB',
        lightCard: '#FFFFFF',
        lightBorder: '#E5E7EB',
        accent: {
          DEFAULT: '#10B981', // Emerald Accent
          hover: '#059669',
          dark: '#065F46',
          light: '#6EE7B7',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Geist', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
