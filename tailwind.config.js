/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      screens: {
        xs: '420px',
        xl: '1200px',
      },
      colors: {
        background: 'var(--bg-primary)',
        'background-alt': 'var(--bg-secondary)',
        surface: 'var(--bg-surface)',
        'surface-hover': 'var(--bg-surface-hover)',
        border: 'var(--border-subtle)',
        'border-strong': 'var(--border-bright)',
        acid: {
          DEFAULT: '#00FF9F',
          glow: 'rgba(0, 255, 159, 0.15)',
          dark: '#00cc7d',
        },
        cyan: {
          DEFAULT: '#00F3FF',
          glow: 'rgba(0, 243, 255, 0.15)',
        },
        obsidian: {
          950: '#040608',
          900: '#070A0E',
          850: '#0B1015',
          800: '#10161E',
          700: '#18202A',
        },
        // Editorial roles of the case-study template; values live in globals.css (--case-*).
        fg: {
          DEFAULT: 'var(--case-fg)',
          muted: 'var(--case-fg-muted)',
          subtle: 'var(--case-fg-subtle)',
        },
        rule: {
          DEFAULT: 'var(--case-rule)',
          strong: 'var(--case-rule-strong)',
        },
        // Backdrop of frames and media while they load.
        canvas: 'var(--case-canvas)',
        // Plates in the project's own colour; panels and small headings in the theme's accent.
        plate: 'var(--case-plate)',
        panel: 'var(--case-panel)',
        tint: 'var(--case-tint-text)',
        accent: 'var(--accent-color)',
      },
      fontSize: {
        // Case-study type scale.
        'case-display': ['clamp(2.75rem, 5.2vw, 4.75rem)', { lineHeight: '1.02', letterSpacing: '-0.035em' }],
        // Next project's name at the bottom of the page.
        'case-next': ['clamp(2.75rem, 8vw, 7.5rem)', { lineHeight: '1', letterSpacing: '-0.04em' }],
        'case-title': ['clamp(1.75rem, 2.8vw, 2.5rem)', { lineHeight: '1.12', letterSpacing: '-0.025em' }],
        // The problem: the largest running text.
        'case-statement': ['clamp(1.375rem, 2.6vw, 2.25rem)', { lineHeight: '1.32', letterSpacing: '-0.02em' }],
        'case-stat': ['clamp(1.375rem, 2.3vw, 2rem)', { lineHeight: '1.1', letterSpacing: '-0.025em' }],
        'case-lead': ['clamp(1.125rem, 1.5vw, 1.375rem)', { lineHeight: '1.45', letterSpacing: '-0.01em' }],
        // Main paragraph of a section (solution, role): between lead and body.
        'case-text': ['clamp(1.0625rem, 1.3vw, 1.25rem)', { lineHeight: '1.6' }],
        'case-body': ['1.0625rem', { lineHeight: '1.7' }],
      },
      spacing: {
        // Vertical rhythm between case-study sections.
        section: 'var(--case-section)',
      },
      fontFamily: {
        mono: ['var(--font-mono)', 'JetBrains Mono', 'Fira Code', 'monospace'],
        sans: ['var(--font-sans)', 'Plus Jakarta Sans', 'Inter', 'sans-serif'],
        condensed: ['var(--font-condensed)', 'Bebas Neue', 'Oswald', 'Impact', 'sans-serif'],
        display: ['var(--font-display)', 'Chakra Petch', 'sans-serif'],
      },
      animation: {
        'scanline': 'scanline 8s linear infinite',
        'pulse-subtle': 'pulseSubtle 3s ease-in-out infinite',
        'radar': 'radar 4s linear infinite',
        'border-draw': 'borderDraw 1s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        // Case gallery autoplay: the active progress segment fills, then the next frame comes in.
        'case-progress': 'caseProgress 5s linear forwards',
      },
      keyframes: {
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(1000%)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0.4 },
        },
        radar: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        caseProgress: {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
      }
    },
  },
  plugins: [],
};
