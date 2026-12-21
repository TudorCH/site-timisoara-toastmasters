/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./*.html', './scripts/*.mjs'],
  theme: {
    extend: {
      colors: {
        primary:  { DEFAULT: '#004165', light: '#006094', dark: '#004165' },
        maroon:   { DEFAULT: '#772432', light: '#8c2b3b', dark: '#5c1a25' },
        gold:     { DEFAULT: '#F2DF74', light: '#f7ea99', dark: '#dcc83a' },
        'tm-gray': { DEFAULT: '#A9B2B1' },
      },
      fontFamily: {
        sans:    ['"Source Sans 3"', 'Arial', 'sans-serif'],
        heading: ['Montserrat', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
