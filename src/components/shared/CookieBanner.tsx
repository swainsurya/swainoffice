import { AnimatePresence, motion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { useUiStore } from '@/stores/uiStore'

export function CookieBanner() {
  const cookieConsent = useUiStore((s) => s.cookieConsent)
  const setCookieConsent = useUiStore((s) => s.setCookieConsent)

  return (
    <AnimatePresence>
      {cookieConsent === null && (
        <motion.aside
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.2 }}
          aria-label="Cookie preferences"
          className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-lg border border-border bg-card p-4 shadow-lg"
        >
          <p className="text-xs leading-relaxed text-muted-foreground">
            swainOffice uses essential cookies to remember your theme and preference settings.
            Authentication sessions are managed securely by Firebase.
          </p>
          <div className="mt-3 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCookieConsent('essential')}
              className="h-7 text-xs"
            >
              Essential only
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setCookieConsent('accepted')}
              className="h-7 text-xs"
            >
              Accept
            </Button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
