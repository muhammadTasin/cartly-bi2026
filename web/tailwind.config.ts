import type { Config } from 'tailwindcss'

const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // `dark:` utilities follow the app's own theme switch, not only the OS.
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: token('ink'), soft: token('ink-soft'), line: token('ink-line') },
        canvas: token('canvas'),
        surface: { DEFAULT: token('surface'), sunk: token('surface-sunk') },
        line: { DEFAULT: token('line'), strong: token('line-strong') },
        fg: { DEFAULT: token('fg'), muted: token('fg-muted'), subtle: token('fg-subtle') },
        primary: { DEFAULT: token('primary'), hover: token('primary-hover'), tint: token('primary-tint') },
        teal: { DEFAULT: token('teal'), strong: token('teal-strong'), tint: token('teal-tint') },
        success: { DEFAULT: token('success'), tint: token('success-tint'), edge: token('success-edge') },
        review: { DEFAULT: token('review'), tint: token('review-tint'), edge: token('review-edge') },
        danger: { DEFAULT: token('danger'), tint: token('danger-tint'), edge: token('danger-edge') },
        info: { DEFAULT: token('info'), tint: token('info-tint'), edge: token('info-edge') },
        stale: { DEFAULT: token('stale'), tint: token('stale-tint'), edge: token('stale-edge') },
        unknown: { DEFAULT: token('unknown'), tint: token('unknown-tint'), edge: token('unknown-edge') },
        mark: { DEFAULT: token('mark'), other: token('mark-other') },
        // Text on solid primary fills: white in light, near-black in dark.
        'on-fill': token('on-fill'),
      },
      fontFamily: {
        sans: ['Archivo', '"Cartly Bangla"', 'system-ui', 'sans-serif'],
        display: ['"Archivo Narrow"', '"Cartly Bangla"', 'Archivo', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Body 16, tables 14, sources and tags 13, headline and large number 30.
        xs: ['0.8125rem', { lineHeight: '1.25rem' }],
        sm: ['0.875rem', { lineHeight: '1.375rem' }],
        base: ['1rem', { lineHeight: '1.5rem' }],
        lg: ['1.125rem', { lineHeight: '1.625rem' }],
        xl: ['1.25rem', { lineHeight: '1.75rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
      },
      borderRadius: {
        chip: '3px',
        control: '8px',
        panel: '3px',
      },
      keyframes: {
        'drawer-in': { from: { transform: 'translateX(24px)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        stamp: { from: { transform: 'rotate(-6deg) scale(1.25)', opacity: '0' }, to: { transform: 'rotate(-6deg) scale(1)', opacity: '1' } },
      },
      animation: {
        'drawer-in': 'drawer-in 180ms ease-out',
        'fade-in': 'fade-in 150ms ease-out',
        stamp: 'stamp 200ms ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config
