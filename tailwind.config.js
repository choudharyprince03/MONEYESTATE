/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Hanken Grotesk Variable"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'system-ui',
          'sans-serif',
        ],
        display: [
          '"Instrument Serif"',
          'Georgia',
          '"Times New Roman"',
          'serif',
        ],
      },
      colors: {
        surface: 'rgb(var(--surface) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        subtle: 'rgb(var(--subtle) / <alpha-value>)',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        'accent-hover': 'rgb(var(--accent-hover) / <alpha-value>)',
        soft: 'rgb(var(--soft) / <alpha-value>)',
        softline: 'rgb(var(--softline) / <alpha-value>)',
        apple: {
          bg: 'var(--bg-subtle)',
          surface: 'var(--surface)',
          ink: 'var(--ink-hex)',
          'ink-secondary': 'var(--muted-hex)',
          accent: 'var(--accent-hex)',
          well: 'var(--well)',
        },
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.23, 1, 0.32, 1)',
        drawer: 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
    },
  },
  plugins: [],
};
