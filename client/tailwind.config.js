/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['Figtree', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: { DEFAULT: '#10222F', 700: '#1B3445', 500: '#4A6172', 300: '#8A9CA8' },
        mist: '#EEF2F5',
        line: '#DAE2E8',
        teal: { DEFAULT: '#0E7C86', dark: '#0A5E66', soft: '#E1F2F3' },
        safe: { DEFAULT: '#1E9E6A', soft: '#E3F5EC' },
        watch: { DEFAULT: '#C98A00', soft: '#FBF1D9' },
        danger: { DEFAULT: '#D1453B', soft: '#FBE7E5' },
      },
    },
  },
  plugins: [],
};
