/** @type {import('tailwindcss').Config} */

// สีทั้งหมดอ่านจากตัวแปร CSS (กำหนดใน index.css และเปลี่ยนตามธีมที่ช่างภาพเลือกได้)
const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // สีพื้นหลัง/พื้นผิว (ชื่อ cocoa คงไว้เพื่อความเข้ากันได้ แต่เปลี่ยนเป็นสีอะไรก็ได้ตามธีม)
        cocoa: {
          950: v('cocoa-950'),
          900: v('cocoa-900'),
          800: v('cocoa-800'),
          700: v('cocoa-700'),
          600: v('cocoa-600'),
        },
        // สีเน้น (ปกติเป็นสีทอง)
        gold: {
          300: v('gold-300'),
          400: v('gold-400'),
          500: v('gold-500'),
          600: v('gold-600'),
        },
        ivory: v('ivory'), // สีตัวอักษรหลัก
        ongold: v('on-gold'), // สีตัวอักษรบนปุ่มสีเน้น
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Noto Serif Thai"', 'serif'],
        sans: ['"Prompt"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
