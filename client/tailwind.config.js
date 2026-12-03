/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        beige: '#F5EFE6',
        cream: '#EFE6D8',
        navy: '#13294B',
        slate: '#3B7A9E',
        'slate-tint': '#B9D3E0',
        terracotta: '#E06D2B',
        'terracotta-tint': '#F7D5BF',
        muted: '#4A5B78',
      },
      fontFamily: {
        sans: ['"Outfit"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"DM Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
