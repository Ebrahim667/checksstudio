import type { Theme } from '../../types'

/** The studio's sun/moon switch, reused so both halves of the product feel like one. */
export default function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  return (
    <button
      className="theme-switch"
      onClick={onToggle}
      role="switch"
      aria-checked={theme === 'dark'}
      aria-label="Dark mode"
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <span className="theme-knob" aria-hidden="true" />
    </button>
  )
}
