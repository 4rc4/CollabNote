import type { ThemeMode } from '~/types/editor'

export function useTheme() {
  const theme = useState<ThemeMode>('collabnote-theme', () => 'light')

  const applyTheme = (mode: ThemeMode) => {
    if (!process.client) return
    document.documentElement.classList.toggle('dark', mode === 'dark')
    document.documentElement.dataset.theme = mode
    window.localStorage.setItem('collabnote-theme', mode)
  }

  if (process.client) {
    onMounted(() => {
      const saved = window.localStorage.getItem('collabnote-theme') as ThemeMode | null
      const next = saved === 'dark' || saved === 'light' ? saved : 'light'
      theme.value = next
      applyTheme(next)
    })
  }

  const setTheme = (mode: ThemeMode) => {
    theme.value = mode
    applyTheme(mode)
  }

  const toggleTheme = () => {
    setTheme(theme.value === 'dark' ? 'light' : 'dark')
  }

  return { theme, setTheme, toggleTheme }
}
