import Cookies from 'js-cookie'
import { create } from 'zustand'

export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'
export type CookieConsent = 'accepted' | 'essential' | null

const THEME_COOKIE_KEY = 'swainoffice_theme'
const CONSENT_COOKIE_KEY = 'swainoffice_consent'

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  return mode === 'system' ? getSystemTheme() : mode
}

function readInitialTheme(): ThemeMode {
  const saved = Cookies.get(THEME_COOKIE_KEY)
  if (saved === 'light' || saved === 'dark' || saved === 'system') {
    return saved
  }
  return 'system'
}

function readInitialConsent(): CookieConsent {
  const saved = Cookies.get(CONSENT_COOKIE_KEY)
  if (saved === 'accepted' || saved === 'essential') {
    return saved
  }
  return null
}

interface UiState {
  theme: ThemeMode
  resolvedTheme: ResolvedTheme
  cookieConsent: CookieConsent
  sidebarOpen: boolean
  setTheme: (theme: ThemeMode) => void
  syncSystemTheme: () => void
  setCookieConsent: (consent: Exclude<CookieConsent, null>) => void
  setSidebarOpen: (open: boolean) => void
}

const initialTheme = readInitialTheme()

export const useUiStore = create<UiState>((set, get) => ({
  theme: initialTheme,
  resolvedTheme: resolveTheme(initialTheme),
  cookieConsent: readInitialConsent(),
  sidebarOpen: true,

  setTheme: (theme) => {
    Cookies.set(THEME_COOKIE_KEY, theme, { expires: 365, sameSite: 'lax' })
    set({ theme, resolvedTheme: resolveTheme(theme) })
  },

  syncSystemTheme: () => {
    if (get().theme === 'system') {
      set({ resolvedTheme: getSystemTheme() })
    }
  },

  setCookieConsent: (consent) => {
    Cookies.set(CONSENT_COOKIE_KEY, consent, { expires: 365, sameSite: 'lax' })
    set({ cookieConsent: consent })
  },

  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
}))
