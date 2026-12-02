import { ArrowRight, Loader2 } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { signInWithGoogle } from '@/features/auth/authService'

export function CtaSection() {
  const navigate = useNavigate()
  const prefersReducedMotion = useReducedMotion()
  const [googleLoading, setGoogleLoading] = useState(false)

  const handleGoogleCta = async () => {
    setGoogleLoading(true)
    try {
      await signInWithGoogle()
      toast.success('Signed in with Google!')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google sign-in failed.'
      toast.error(message)
      if (message.includes('already exists')) {
        navigate('/login')
      }
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <section className="relative overflow-hidden border-b border-border py-24 sm:py-32">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_65%_at_50%_100%,var(--border),transparent)] opacity-40"
      />
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.55, 0.35] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -bottom-24 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-foreground/[0.06] blur-3xl"
        />
      )}

      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
        whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.45 }}
        className="relative mx-auto flex max-w-3xl flex-col items-center px-6 text-center"
      >
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Ready for a quieter workspace?
        </h2>
        <p className="mt-4 max-w-md text-base text-muted-foreground">
          Create an account with Gmail or email in seconds and start drafting documents,
          spreadsheets, and slides.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            size="lg"
            disabled={googleLoading}
            onClick={() => void handleGoogleCta()}
            className="h-10 px-6 transition-transform hover:-translate-y-0.5"
          >
            {googleLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="mr-2 h-4 w-4" />
            )}
            Continue with Gmail
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="h-10 px-6 transition-transform hover:-translate-y-0.5"
          >
            <Link to="/signup">Create free account</Link>
          </Button>
          <Button asChild variant="ghost" size="lg" className="h-10 px-5">
            <Link to="/login">Log in</Link>
          </Button>
        </div>
      </motion.div>
    </section>
  )
}
