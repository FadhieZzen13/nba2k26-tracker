import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        court: '#0f172a',
      },
    },
  },
  plugins: [],
} satisfies Config;
