import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#08111e',
        card: '#111c2d',
        accent: '#6ee7b7',
        line: '#22324a',
        muted: '#96a3ba',
        danger: '#f87171',
        warning: '#fbbf24',
      },
      fontFamily: {
        sans: ['"Manrope"', 'ui-sans-serif', 'system-ui'],
        display: ['"Space Grotesk"', '"Manrope"', 'ui-sans-serif', 'system-ui'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(110, 231, 183, 0.12), 0 12px 48px rgba(8, 17, 30, 0.45)',
      },
      backgroundImage: {
        'grid-fade':
          'linear-gradient(rgba(150,163,184,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(150,163,184,0.07) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};

export default config;
