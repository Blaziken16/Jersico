/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        anton: ['Anton', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      },
      colors: {
        ink: 'var(--ink)',
        bg: 'var(--bg)',
        mut: 'var(--mut)',
        line: 'var(--line)',
        card: 'var(--card)',
      }
    },
  },
  plugins: [],
}
