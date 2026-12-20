import { Icon } from '../components/Icon.tsx'
import { setTheme } from './theme.ts'
import { useTheme } from './useTheme.ts'

/** Switches between the dark and the light theme; its text says which one it switches to. */
export function ThemeToggle() {
  const theme = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'

  return (
    <button type="button" onClick={() => setTheme(next)}>
      <Icon name={next === 'light' ? 'sun' : 'moon'} />
      {/* TEMPORARY: plain English until the *API module and errors* feature adds the translations (t). */}
      {next === 'light' ? 'Light theme' : 'Dark theme'}
    </button>
  )
}
