/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // FixIt brand colors
        primary:   { DEFAULT: '#FF5722', light: '#FF7043', dark: '#E64A19' },
        secondary: { DEFAULT: '#212121', light: '#424242', dark: '#000000' },
        accent:    '#FFC107',
        surface:   '#FAFAFA',
      },
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        body:    ['DM Sans', 'sans-serif'],
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.5rem',
      }
    },
  },
  plugins: [],
};
