/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#1A73E8',
          'blue-dark': '#0C47A1',
          'blue-light': '#E8F4FD',
          teal: '#0F6E56',
          'teal-light': '#E1F5EE',
          amber: '#854F0B',
          'amber-light': '#FAEEDA',
          purple: '#534AB7',
          'purple-light': '#EEEDFE',
          red: '#A32D2D',
          'red-light': '#FCEBEB',
          gray: '#5F5E5A',
          'gray-light': '#EAEAEA',
          dark: '#0F0F0E',
          'dark-card': '#1C1C1A',
          border: '#D2D2CA',
          'border-dark': '#2E2E2A',
          text: '#1A1A1A',
          'text-dark': '#E6E6DF',
          'text-muted': '#5F5E5A',
          'text-muted-dark': '#A09F9A',
        }
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      }
    },
  },
  plugins: [],
}
