/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Playfair Display"', 'serif'],
        sans: ['"Inter"', 'sans-serif'],
      },
      colors: {
        paper: '#f4ecd8',
        ink: '#2c2c2c',
        gold: '#d4af37',
        crimson: '#8a0303',
      }
    },
  },
  plugins: [],
}
