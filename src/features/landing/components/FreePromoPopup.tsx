import { ArrowRight, BadgeCheck, Gift, Sparkles, X, Zap } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface PromoVariant {
  id: string
  badge: string
  title: string
  description: string
  cta: string
  icon: typeof Sparkles
  cardClass: string
  badgeClass: string
}

export const FREE_PROMO_VARIANTS: PromoVariant[] = [
  {
    id: 'spotlight',
    badge: '100% Free Forever',
    title: 'Everything is free to use',
    description: 'Word Docs, Formula Sheets, and Slides—no paywalls, no trials, no credit card.',
    cta: 'Start free',
    icon: Sparkles,
    cardClass: 'border-foreground/20 bg-foreground text-background shadow-2xl',
    badgeClass: 'bg-background/15 text-background border-background/20',
  },
  {
    id: 'ticket',
    badge: '$0 / month',
    title: 'Zero subscriptions, ever',
    description: 'Create unlimited documents, spreadsheets, and presentations right in your browser.',
    cta: 'Try it now',
    icon: Gift,
    cardClass: 'border-dashed border-2 border-foreground/30 bg-card text-foreground shadow-xl',
    badgeClass: 'bg-muted text-foreground border-border',
  },
  {
    id: 'emerald',
    badge: 'All Tools Unlocked',
    title: 'Pro features at $0',
    description: 'Export .doc, .pdf, .csv, and .png with full ribbon toolbars—100% free.',
    cta: 'Create workspace',
    icon: BadgeCheck,
    cardClass:
      'border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-card to-card text-foreground shadow-xl backdrop-blur-md',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  },
  {
    id: 'amber',
    badge: 'No Hidden Fees',
    title: 'Free for everyone',
    description: 'Built for students, creators, and teams. Every single editor is free to use.',
    cta: 'Get started',
    icon: Zap,
    cardClass:
      'border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-card to-card text-foreground shadow-xl backdrop-blur-md',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25',
  },
]

function randomDelay(minMs: number, maxMs: number): number {
  return Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs
}

function pickRandomIndex(excludeIdx: number): number {
  if (FREE_PROMO_VARIANTS.length <= 1) return 0
  let next = Math.floor(Math.random() * FREE_PROMO_VARIANTS.length)
  if (next === excludeIdx) {
    next = (next + 1) % FREE_PROMO_VARIANTS.length
  }
  return next
}

interface FreePromoPopupProps {
  initialDelayRangeMs?: [number, number]
  repeatDelayRangeMs?: [number, number]
  displayDurationMs?: number
}

export function FreePromoPopup({
  initialDelayRangeMs = [5000, 12000],
  repeatDelayRangeMs = [16000, 30000],
  displayDurationMs = 7500,
}: FreePromoPopupProps) {
  const prefersReducedMotion = useReducedMotion()
  const [visible, setVisible] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [variantIdx, setVariantIdx] = useState(() =>
    Math.floor(Math.random() * FREE_PROMO_VARIANTS.length),
  )
  const [cycle, setCycle] = useState(0)

  // Schedule next random popup appearance
  useEffect(() => {
    if (dismissed || visible) return
    const [minMs, maxMs] = cycle === 0 ? initialDelayRangeMs : repeatDelayRangeMs
    const delay = randomDelay(minMs, maxMs)

    const showTimer = setTimeout(() => {
      setVariantIdx((prev) => pickRandomIndex(prev))
      setVisible(true)
      setCycle((c) => c + 1)
    }, delay)

    return () => clearTimeout(showTimer)
  }, [dismissed, visible, cycle, initialDelayRangeMs, repeatDelayRangeMs])

  // Auto-hide after displayDurationMs unless hovered
  useEffect(() => {
    if (!visible || hovered || dismissed) return
    const hideTimer = setTimeout(() => {
      setVisible(false)
    }, displayDurationMs)
    return () => clearTimeout(hideTimer)
  }, [visible, hovered, dismissed, displayDurationMs])

  const variant = FREE_PROMO_VARIANTS[variantIdx]
  const Icon = variant.icon
  const isDarkInverted = variant.id === 'spotlight'

  return (
    <AnimatePresence>
      {visible && !dismissed && (
        <motion.aside
          key={variant.id}
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          aria-label="Free access announcement"
          className={cn(
            'fixed bottom-4 left-4 z-40 w-[calc(100vw-2rem)] max-w-[330px] rounded-2xl border p-4 sm:left-6',
            variant.cardClass,
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium',
                variant.badgeClass,
              )}
            >
              <Icon className="h-3 w-3" aria-hidden="true" />
              {variant.badge}
            </span>
            <button
              type="button"
              onClick={() => {
                setVisible(false)
                setDismissed(true)
              }}
              aria-label="Close free announcement"
              className={cn(
                'rounded-md p-1 transition-colors',
                isDarkInverted
                  ? 'text-background/70 hover:bg-background/15 hover:text-background'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="mt-2.5 text-sm font-semibold tracking-tight">{variant.title}</p>
          <p
            className={cn(
              'mt-1 text-xs leading-relaxed',
              isDarkInverted ? 'text-background/80' : 'text-muted-foreground',
            )}
          >
            {variant.description}
          </p>

          <div className="mt-3 flex items-center justify-between">
            <Button
              asChild
              size="xs"
              variant={isDarkInverted ? 'secondary' : 'default'}
              className="h-7 px-3 text-xs"
            >
              <Link to="/signup">
                {variant.cta}
                <ArrowRight className="ml-1 h-3 w-3" />
              </Link>
            </Button>
            <span
              className={cn(
                'font-mono text-[10px]',
                isDarkInverted ? 'text-background/60' : 'text-muted-foreground',
              )}
            >
              Always Free
            </span>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
