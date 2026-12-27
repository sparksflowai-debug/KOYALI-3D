/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          950: '#0a1410',
          900: '#0f1f18',
          800: '#162d23',
          700: '#1f3e30',
          600: '#2a5340',
        },
        gold: {
          300: '#ebd18a',
          400: '#d4af37',
          500: '#b89428',
          600: '#94741c',
        },
        ivory: {
          50: '#fbf9f4',
          100: '#f5f1e8',
          200: '#e8e0cf',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
