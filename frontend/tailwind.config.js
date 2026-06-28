/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'wave': 'wave-pulse ease-in-out infinite',
        'glow': 'glow-pulse 2s ease-in-out infinite',
        'float': 'float-mic 3s ease-in-out infinite',
        'ring': 'ring-expand 1.5s ease-out infinite',
      },
    },
  },
  plugins: [],
}
