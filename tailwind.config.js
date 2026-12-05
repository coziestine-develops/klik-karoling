/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#103C2E', night: '#0B2A20' },
        christmas: '#C8102E',
        cream: { DEFAULT: '#FFF7E8', deep: '#F2EAD7' },
        gold: '#F2B632',
        ink: '#17352A',
      },
     fontFamily: {
        display: ['Syne', 'system-ui', 'sans-serif'],
        sans: ['Google Sans', 'system-ui', 'sans-serif'],
        mono: ['Google Sans', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        // 2px outline plus a hard offset shadow, the look of every card and button
        card: '0 0 0 2px #103C2E, 6px 6px 0 #103C2E',
        hard: '4px 4px 0 #0B2A20',
      },
    },
  },
  plugins: [],
};
