import { Monitor, Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useUiStore, type ThemeMode } from '@/stores/uiStore'

const cycleOrder: ThemeMode[] = ['light', 'dark', 'system']

const labels: Record<ThemeMode, string> = {
  light: 'Light theme',
  dark: 'Dark theme',
  system: 'System theme',
}

export function ThemeToggle() {
  const theme = useUiStore((s) => s.theme)
  const setTheme = useUiStore((s) => s.setTheme)

  const handleCycle = () => {
    const nextIndex = (cycleOrder.indexOf(theme) + 1) % cycleOrder.length
    setTheme(cycleOrder[nextIndex])
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={handleCycle}
      aria-label={`Switch theme (current: ${labels[theme]})`}
      title={labels[theme]}
      className="h-8 w-8 rounded-md border border-transparent hover:border-border"
    >
      {theme === 'light' && <Sun className="h-4 w-4" />}
      {theme === 'dark' && <Moon className="h-4 w-4" />}
      {theme === 'system' && <Monitor className="h-4 w-4" />}
    </Button>
  )
}
