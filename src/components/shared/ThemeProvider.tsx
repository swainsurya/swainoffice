import { MotionConfig } from 'motion/react'
import { useEffect, type ReactNode } from 'react'
import { useUiStore } from '@/stores/uiStore'

interface ThemeProviderProps {
  children: ReactNode
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const resolvedTheme = useUiStore((s) => s.resolvedTheme)
  const syncSystemTheme = useUiStore((s) => s.syncSystemTheme)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolvedTheme === 'dark')
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => syncSystemTheme()
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [syncSystemTheme])

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
