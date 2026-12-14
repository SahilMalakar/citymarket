import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: {
          50: '#f7f7f8',
          100: '#eeeef1',
          200: '#d8d9df',
          300: '#b6b8c2',
          400: '#8d909f',
          500: '#6e7283',
          600: '#575a6b',
          700: '#474957',
          800: '#3d3f4a',
          900: '#1a1b22',
          950: '#101117',
        },
        brand: {
          50: '#fff1ed',
          100: '#ffe0d4',
          200: '#ffbda9',
          300: '#ff9072',
          400: '#ff5f3b',
          500: '#fb3b15',
          600: '#ec220b',
          700: '#c4180c',
          800: '#9c1812',
          900: '#7e1812',
          950: '#440807',
        },
      },
      backgroundImage: {
        'grad-brand': 'linear-gradient(135deg,#ff5f3b 0%,#fb3b15 50%,#c4180c 100%)',
        'grad-mesh': 'radial-gradient(at 20% 10%,#ffd6c8 0,transparent 50%),radial-gradient(at 80% 0%,#ffe9b8 0,transparent 50%),radial-gradient(at 70% 60%,#ffc9b8 0,transparent 50%),radial-gradient(at 0% 90%,#ffd0c0 0,transparent 50%)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        'fade-up': 'fade-up .6s ease-out both',
        shimmer: 'shimmer 2.5s linear infinite',
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
