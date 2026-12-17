/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // โทนสีน้ำตาลเข้ม/ดำ
        cocoa: {
          950: '#120c08',
          900: '#1a120d',
          800: '#241812',
          700: '#33231a',
          600: '#4a3427',
        },
        // สีทอง
        gold: {
          300: '#e6cf9f',
          400: '#d8b97a',
          500: '#c9a96a',
          600: '#a88a4f',
        },
        ivory: '#f6f1e7',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Noto Serif Thai"', 'serif'],
        sans: ['"Prompt"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
