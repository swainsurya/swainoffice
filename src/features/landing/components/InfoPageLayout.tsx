import { ArrowLeft } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Footer } from '@/features/landing/components/Footer'
import { Navbar } from '@/features/landing/components/Navbar'

interface InfoPageLayoutProps {
  eyebrow: string
  title: string
  subtitle: string
  updatedAt?: string
  children: ReactNode
}

export function InfoPageLayout({
  eyebrow,
  title,
  subtitle,
  updatedAt,
  children,
}: InfoPageLayoutProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1 border-b border-border py-16 sm:py-24">
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mx-auto max-w-3xl px-6"
        >
          <Button asChild variant="ghost" size="sm" className="-ml-2 mb-6 h-8 text-xs">
            <Link to="/">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Back to home
            </Link>
          </Button>

          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">{subtitle}</p>
          {updatedAt && (
            <p className="mt-3 font-mono text-[11px] text-muted-foreground">
              Last updated: {updatedAt}
            </p>
          )}

          <div className="mt-10 space-y-8 border-t border-border pt-8 text-sm leading-relaxed text-muted-foreground">
            {children}
          </div>
        </motion.div>
      </main>
      <Footer />
    </div>
  )
}
