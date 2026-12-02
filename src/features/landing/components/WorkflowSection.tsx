import { CheckCircle2, Command, FileDown, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const SHORTCUTS = [
  {
    keys: 'Ctrl + S',
    title: 'Manual Cloud Save',
    detail: 'Commits document chunks to Firestore on demand with toast confirmation.',
  },
  {
    keys: 'Ctrl + F',
    title: 'Find & Replace',
    detail: 'Highlights every match across your Word document with one-click replace.',
  },
  {
    keys: 'Ctrl + D',
    title: 'Duplicate Slide Element',
    detail: 'Clones shapes, text boxes, or tables instantly on the active slide canvas.',
  },
  {
    keys: 'F5',
    title: 'Start Presentation',
    detail: 'Launches fullscreen slide show with transitions and speaker notes.',
  },
]

const EXPORT_FORMATS = [
  { ext: '.PDF', label: 'Print & PDF' },
  { ext: '.DOC', label: 'Word Doc' },
  { ext: '.CSV', label: 'Sheet CSV' },
  { ext: '.PNG', label: 'Slide Image' },
  { ext: '.HTML', label: 'Web Page' },
  { ext: '.JSON', label: 'Deck Backup' },
]

const STEPS = [
  { step: '01', title: 'Sign in with Gmail', desc: '1-click Google OAuth or email sign-up' },
  { step: '02', title: 'Edit with Ribbon Tools', desc: 'Full Word, Sheet, and Slide toolbars' },
  { step: '03', title: 'Save & Export Anywhere', desc: 'Explicit Ctrl+S save and universal exports' },
]

export function WorkflowSection() {
  const prefersReducedMotion = useReducedMotion()
  const [activeShortcut, setActiveShortcut] = useState(0)
  const [activeStep, setActiveStep] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion) return
    const timer = setInterval(() => {
      setActiveStep((s) => (s + 1) % STEPS.length)
    }, 2200)
    return () => clearInterval(timer)
  }, [prefersReducedMotion])

  return (
    <section id="workflow" className="border-b border-border py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Workflow
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Built for speed from first click to final export.
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Interactive Shortcuts Card */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="rounded-xl border border-border bg-card p-6 lg:col-span-7"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                <Command className="h-3.5 w-3.5 text-foreground" />
                Keyboard-First Controls
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">Click a shortcut</span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SHORTCUTS.map((item, idx) => (
                <button
                  key={item.keys}
                  type="button"
                  onClick={() => setActiveShortcut(idx)}
                  className={cn(
                    'rounded-lg border px-3 py-2.5 text-left transition-all',
                    activeShortcut === idx
                      ? 'border-foreground bg-foreground text-background shadow-xs'
                      : 'border-border bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground',
                  )}
                >
                  <p className="font-mono text-xs font-semibold">{item.keys}</p>
                  <p className="mt-0.5 truncate text-[11px] opacity-80">{item.title}</p>
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-lg border border-border bg-background px-4 py-3">
              <Zap className="h-4 w-4 shrink-0 text-foreground" />
              <div>
                <p className="text-xs font-medium text-foreground">
                  {SHORTCUTS[activeShortcut].title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {SHORTCUTS[activeShortcut].detail}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Animated Export Formats Card */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="rounded-xl border border-border bg-card p-6 lg:col-span-5"
          >
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
              <FileDown className="h-3.5 w-3.5 text-foreground" />
              Universal Exports
            </span>
            <p className="mt-2 text-xs text-muted-foreground">
              Export Word documents, spreadsheets, and slide decks into standard portable formats.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {EXPORT_FORMATS.map((fmt) => (
                <motion.div
                  key={fmt.ext}
                  whileHover={prefersReducedMotion ? undefined : { y: -3, scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                  className="rounded-lg border border-border bg-background p-2.5 text-center"
                >
                  <p className="font-mono text-xs font-semibold text-foreground">{fmt.ext}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">{fmt.label}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Live 3-Step Flow Card */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.14 }}
            className="rounded-xl border border-border bg-card p-6 lg:col-span-12"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 text-foreground" />
                Zero-Friction Workspace
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                Owner-only Firestore security rules
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              {STEPS.map((item, idx) => {
                const isActive = idx === activeStep
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={cn(
                      'flex items-start gap-3 rounded-lg border p-4 text-left transition-all',
                      isActive
                        ? 'border-foreground bg-background shadow-xs'
                        : 'border-border bg-background/50 opacity-75 hover:opacity-100',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold transition-colors',
                        isActive
                          ? 'bg-foreground text-background'
                          : 'border border-border bg-muted text-muted-foreground',
                      )}
                    >
                      {isActive ? <CheckCircle2 className="h-3.5 w-3.5" /> : item.step}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{item.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
