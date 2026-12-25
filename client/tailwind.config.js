/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FFF8F0',
        sand: '#F3E6D6',
        forest: {
          DEFAULT: '#0C3B40',
          light: '#165E66',
          dark: '#062024',
        },
        charcoal: {
          DEFAULT: '#132326',
          muted: '#4C6063',
        },
        gold: {
          DEFAULT: '#E8922D',
          light: '#F7C06B',
          dark: '#C26B12',
        },
        terracotta: {
          DEFAULT: '#D45D3B',
          light: '#E87E5F',
          dark: '#A94123',
        },
        aurora: '#1C7C7D',
        'pure-white': '#ffffff',
        'pure-black': '#000000',
        'accent-gold': '#E8922D',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['"Plus Jakarta Sans"', 'Poppins', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        editorial: '0 24px 60px -18px rgba(6, 32, 36, 0.22)',
        card: '0 10px 35px -12px rgba(12, 59, 64, 0.14)',
        glow: '0 12px 35px -6px rgba(232, 146, 45, 0.45)',
      },
    },
  },
  plugins: [],
};
