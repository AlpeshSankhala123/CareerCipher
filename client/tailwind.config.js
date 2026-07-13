/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Inter"', 'system-ui', 'sans-serif'] },
      colors: {
        ai: {
          50: '#faf5ff', 100: '#f3e8ff', 400: '#c084fc', 500: '#a855f7',
          600: '#9333ea', 700: '#7e22ce', 900: '#581c87',
        },
      },
      animation: { 'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite' },
    },
  },
  plugins: [],
};
