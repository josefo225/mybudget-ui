import { Icon } from '../components/Icon.tsx'
import { setTheme } from './theme.ts'
import { t } from '../i18n/t.ts'
import { useTheme } from './useTheme.ts'

/** Switches between the dark and the light theme; its text says which one it switches to. */
export function ThemeToggle() {
  const theme = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'

  return (
    <button type="button" onClick={() => setTheme(next)}>
      <Icon name={next === 'light' ? 'sun' : 'moon'} />
      {next === 'light' ? t('theme.light') : t('theme.dark')}
    </button>
  )
}
