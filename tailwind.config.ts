import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/hooks/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--site-secondary-rgb) / <alpha-value>)',
        'paper-light': 'rgb(var(--site-secondary-rgb) / <alpha-value>)',
        'paper-white': '#FAF5E7',
        ink: 'rgb(var(--site-primary-rgb) / <alpha-value>)',
        ballpoint: '#24467D',
        stamp: 'rgb(var(--site-accent-rgb) / <alpha-value>)',
        uniform: '#545C3E',
        primary: 'rgb(var(--site-primary-rgb) / <alpha-value>)',
        secondary: 'rgb(var(--site-secondary-rgb) / <alpha-value>)',
        accent: 'rgb(var(--site-accent-rgb) / <alpha-value>)',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Arial Narrow', 'sans-serif'],
        body: ['var(--font-body)', 'Courier New', 'monospace'],
        hand: ['var(--font-hand)', 'cursive'],
        sans: ['var(--font-body)', 'Courier New', 'monospace'],
        serif: ['var(--font-display)', 'Arial Narrow', 'sans-serif'],
        mono: ['var(--font-body)', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
