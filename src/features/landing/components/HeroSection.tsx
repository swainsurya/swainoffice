import { ArrowRight, Check, ChevronDown, FileText, Presentation, Sparkles, Table2 } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

const HERO_WORDS = ['documents.', 'spreadsheets.', 'presentations.']

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const [wordIndex, setWordIndex] = useState(0)
  const [pointer, setPointer] = useState({ x: 50, y: 30, active: false })

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })
  const cardsY = useTransform(scrollYProgress, [0, 1], [0, prefersReducedMotion ? 0 : -40])

  useEffect(() => {
    if (prefersReducedMotion) return
    const interval = setInterval(() => {
      setWordIndex((i) => (i + 1) % HERO_WORDS.length)
    }, 2400)
    return () => clearInterval(interval)
  }, [prefersReducedMotion])

  const fadeUp = (delay: number) => ({
    initial: prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 },
    animate: prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 },
    transition: { duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] as const },
  })

  return (
    <section
      ref={sectionRef}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        setPointer({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
          active: true,
        })
      }}
      onMouseLeave={() => setPointer((p) => ({ ...p, active: false }))}
      className="relative overflow-hidden border-b border-border"
    >
      {/* Animated grid backdrop + cursor spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:64px_64px] opacity-35 [mask-image:radial-gradient(ellipse_68%_60%_at_50%_0%,#000_55%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        style={{
          background: pointer.active
            ? `radial-gradient(480px circle at ${pointer.x}% ${pointer.y}%, color-mix(in oklch, var(--foreground) 7%, transparent), transparent 70%)`
            : undefined,
        }}
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
      />

      {/* Ambient animated glow orbs */}
      {!prefersReducedMotion && (
        <>
          <motion.div
            aria-hidden="true"
            animate={{ x: [0, 36, -18, 0], y: [0, -24, 18, 0], scale: [1, 1.08, 0.96, 1] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-foreground/[0.045] blur-3xl"
          />
          <motion.div
            aria-hidden="true"
            animate={{ x: [0, -32, 24, 0], y: [0, 22, -14, 0], scale: [1, 0.94, 1.07, 1] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute top-20 right-1/5 h-80 w-80 rounded-full bg-foreground/[0.035] blur-3xl"
          />
        </>
      )}

      <div className="relative mx-auto flex max-w-6xl flex-col items-center px-6 pb-20 pt-20 text-center sm:pb-24 sm:pt-28">
        <motion.div {...fadeUp(0)}>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/85 px-3.5 py-1 font-mono text-xs text-muted-foreground shadow-xs backdrop-blur-sm">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              {!prefersReducedMotion && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              )}
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Docs · Sheets · Slides — All in one workspace
          </span>
        </motion.div>

        <motion.h1
          {...fadeUp(0.08)}
          className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-6xl sm:leading-[1.08]"
        >
          Write, calculate, and present your{' '}
          <span className="relative inline-flex h-[1.15em] min-w-[230px] justify-center overflow-hidden align-bottom sm:min-w-[340px]">
            <AnimatePresence mode="wait">
              <motion.span
                key={HERO_WORDS[wordIndex]}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
                animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -20 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="bg-gradient-to-r from-foreground via-foreground/80 to-foreground/55 bg-clip-text text-transparent"
              >
                {HERO_WORDS[wordIndex]}
              </motion.span>
            </AnimatePresence>
          </span>
        </motion.h1>

        <motion.p
          {...fadeUp(0.16)}
          className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
        >
          swainOffice brings an MS Word-class document editor, formula-driven spreadsheets, and
          interactive slide decks into one fast, distraction-free cloud workspace.
        </motion.p>

        <motion.div
          {...fadeUp(0.24)}
          className="mt-9 flex flex-wrap items-center justify-center gap-3"
        >
          <Button asChild size="lg" className="h-10 px-5 shadow-sm transition-transform hover:-translate-y-0.5">
            <Link to="/signup">
              Start writing free
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-10 px-5 transition-transform hover:-translate-y-0.5">
            <a href="#preview">
              Try interactive preview
              <ChevronDown className="ml-1.5 h-4 w-4" />
            </a>
          </Button>
        </motion.div>

        {/* Live Animated Mini-Workspace Showcase */}
        <motion.div
          style={{ y: cardsY }}
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="mt-14 grid w-full max-w-4xl grid-cols-1 gap-4 text-left sm:grid-cols-3"
        >
          {/* Doc Card */}
          <motion.a
            href="#preview"
            whileHover={prefersReducedMotion ? undefined : { y: -4 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="group rounded-xl border border-border bg-card/90 p-4 shadow-sm backdrop-blur-sm transition-colors hover:border-foreground/30"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-foreground">
                <FileText className="h-3.5 w-3.5" />
                Word Doc
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                <Check className="h-2.5 w-2.5 text-emerald-500" />
                Saved
              </span>
            </div>
            <div className="mt-3 space-y-2 rounded-lg border border-border/70 bg-background p-3">
              <div className="flex items-center gap-1 border-b border-border/60 pb-1.5 font-mono text-[10px] text-muted-foreground">
                <span className="rounded bg-foreground px-1 text-background">B</span>
                <span>I</span>
                <span>U</span>
                <span className="ml-auto">H1</span>
              </div>
              <p className="text-xs font-semibold text-foreground">Q4 Architecture Brief</p>
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded bg-muted" />
                <div className="h-1.5 w-4/5 rounded bg-muted" />
              </div>
            </div>
          </motion.a>

          {/* Sheet Card */}
          <motion.a
            href="#preview"
            whileHover={prefersReducedMotion ? undefined : { y: -4 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="group rounded-xl border border-border bg-card/90 p-4 shadow-sm backdrop-blur-sm transition-colors hover:border-foreground/30"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-foreground">
                <Table2 className="h-3.5 w-3.5" />
                Spreadsheet
              </span>
              <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                =SUM(D2:D4)
              </span>
            </div>
            <div className="mt-3 overflow-hidden rounded-lg border border-border/70 bg-background font-mono text-[10px]">
              <div className="grid grid-cols-3 border-b border-border/70 bg-muted/40 px-2 py-1 text-muted-foreground">
                <span>Item</span>
                <span>Qty</span>
                <span className="text-right">Total</span>
              </div>
              <div className="grid grid-cols-3 border-b border-border/50 px-2 py-1 text-muted-foreground">
                <span>Cloud</span>
                <span>12</span>
                <span className="text-right text-foreground">$240</span>
              </div>
              <div className="grid grid-cols-3 bg-foreground/[0.04] px-2 py-1 font-medium text-foreground">
                <span>Total</span>
                <span />
                <span className="text-right">$1,480</span>
              </div>
            </div>
          </motion.a>

          {/* Slides Card */}
          <motion.a
            href="#preview"
            whileHover={prefersReducedMotion ? undefined : { y: -4 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="group rounded-xl border border-border bg-card/90 p-4 shadow-sm backdrop-blur-sm transition-colors hover:border-foreground/30"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-foreground">
                <Presentation className="h-3.5 w-3.5" />
                Slides Deck
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                <Sparkles className="h-2.5 w-2.5" />
                F5 Present
              </span>
            </div>
            <div className="mt-3 flex aspect-[16/9] flex-col justify-between rounded-lg border border-border/70 bg-foreground p-3 text-background">
              <span className="font-mono text-[9px] opacity-60">SLIDE 01 · 16:9</span>
              <div>
                <p className="text-xs font-semibold">Product Launch</p>
                <p className="text-[10px] opacity-75">Themes · Shapes · Transitions</p>
              </div>
            </div>
          </motion.a>
        </motion.div>
      </div>
    </section>
  )
}
