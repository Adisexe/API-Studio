import { useCallback, useState } from 'react'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'api-studio-theme'

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(currentTheme)

  const toggle = useCallback(() => {
    const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark'
    const root = document.documentElement
    root.classList.add('theme-switching')
    root.dataset.theme = next
    requestAnimationFrame(() =>
      requestAnimationFrame(() => root.classList.remove('theme-switching')),
    )
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // not persisted, still applied
    }
    setTheme(next)
  }, [])

  return { theme, toggle }
}
