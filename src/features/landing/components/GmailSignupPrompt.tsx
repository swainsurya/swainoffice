import { ArrowRight, Loader2, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { signInWithGoogle } from '@/features/auth/authService'
import { useAuthStore } from '@/stores/authStore'

const DISMISS_STORAGE_KEY = 'swainoffice_gmail_prompt_dismissed'
const SCROLL_TRIGGER_PX = 80

function isDismissedInSession(): boolean {
  try {
    return typeof window !== 'undefined' && window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function saveDismissedInSession(): void {
  try {
    window.sessionStorage.setItem(DISMISS_STORAGE_KEY, '1')
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

export function GmailSignupPrompt() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const loading = useAuthStore((s) => s.loading)
  const initialized = useAuthStore((s) => s.initialized)

  const [dismissed, setDismissed] = useState(isDismissedInSession)
  const [scrolledPastThreshold, setScrolledPastThreshold] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const eligible = initialized && !loading && !user && !dismissed
  const open = eligible && scrolledPastThreshold

  useEffect(() => {
    if (!eligible) return

    const checkScroll = () => {
      if (window.scrollY >= SCROLL_TRIGGER_PX) {
        setScrolledPastThreshold(true)
      }
    }

    checkScroll()
    window.addEventListener('scroll', checkScroll, { passive: true })
    return () => window.removeEventListener('scroll', checkScroll)
  }, [eligible])

  const handleDismiss = () => {
    saveDismissedInSession()
    setDismissed(true)
  }

  const handleGmailSignup = async () => {
    setSubmitting(true)
    try {
      await signInWithGoogle()
      toast.success('Signed in with Google!')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google sign-up failed.'
      toast.error(message)
      if (message.includes('already exists')) {
        navigate('/login')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ opacity: 0, y: -16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.98 }}
          transition={{ duration: 0.22 }}
          aria-label="Gmail sign-up suggestion"
          className="fixed inset-x-4 top-17 z-50 rounded-xl border border-border bg-card p-4 shadow-xl sm:inset-x-auto sm:right-6 sm:w-[360px]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-background">
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Sign up with Gmail
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Quick 1-click Google account sign-up
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss Gmail sign-up prompt"
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Create your free swainOffice workspace in seconds using your Gmail account to start
            creating Docs, Sheets, and Slides.
          </p>

          <div className="mt-3.5 flex flex-col gap-2">
            <Button
              type="button"
              size="sm"
              disabled={submitting}
              onClick={() => void handleGmailSignup()}
              className="h-9 w-full text-xs font-medium"
            >
              {submitting ? (
                <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowRight className="mr-2 h-3.5 w-3.5" />
              )}
              Continue with Gmail / Google
            </Button>

            <div className="flex items-center justify-between px-0.5 text-[11px] text-muted-foreground">
              <Link
                to="/signup"
                onClick={handleDismiss}
                className="underline underline-offset-4 hover:text-foreground"
              >
                Use email instead
              </Link>
              <button
                type="button"
                onClick={handleDismiss}
                className="hover:text-foreground"
              >
                Not now
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
