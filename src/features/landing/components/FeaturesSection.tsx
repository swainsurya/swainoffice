import { ArrowUpRight, FileText, Keyboard, Lock, Presentation, Save, Table2 } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useState, type MouseEvent } from 'react'

const CAPABILITY_TICKER = [
  'MS Word Ribbon',
  'Find & Replace',
  'Merged Tables & Checklists',
  'Formula Spreadsheets',
  'CSV Import & Export',
  '6 Slide Layouts',
  'Transitions & Animations',
  'Speaker Notes',
  'Ctrl+S Cloud Save',
  '.doc / .pdf / .png Export',
  'Dark & Light Themes',
  'Gmail 1-Click Sign-Up',
]

const features = [
  {
    icon: FileText,
    tag: 'MS Word Suite',
    title: 'Rich Word Documents',
    description:
      'Full ribbon toolbar with fonts, colors, highlights, sub/superscript, checklists, mergeable tables, page setup, Find & Replace, and .doc / PDF export.',
  },
  {
    icon: Table2,
    tag: 'Grid & Formulas',
    title: 'Formula Spreadsheets',
    description:
      'Multi-sheet workbooks powered by Univer with live formula evaluation, cell formatting, sorting, filtering, and instant CSV import/export.',
  },
  {
    icon: Presentation,
    tag: 'Visual Decks',
    title: 'Interactive Presentations',
    description:
      'Slide layouts, 8 themes, double-click inline text, shapes, tables, speaker notes, slide transitions, PNG/PDF export, and F5 Present Mode.',
  },
  {
    icon: Save,
    tag: 'Manual Control',
    title: 'Explicit Cloud Save',
    description:
      'Edit at full speed with zero background clutter, then save cleanly on demand with the Save button or Ctrl/Cmd+S with unsaved-leave protection.',
  },
  {
    icon: Lock,
    tag: 'Owner-Only',
    title: 'Private by Default',
    description:
      'Strict Firestore security rules tied to your authenticated account, plus Google/Gmail, GitHub, and email sign-in via Firebase Auth.',
  },
  {
    icon: Keyboard,
    tag: 'Fast UX',
    title: 'Accessible & Themeable',
    description:
      'Geist typography, live Light/Dark/System themes, keyboard shortcuts across every editor, toast notifications, and confirmation dialogs.',
  },
]

function FeatureCard({
  feature,
  index,
  prefersReducedMotion,
}: {
  feature: (typeof features)[number]
  index: number
  prefersReducedMotion: boolean | null
}) {
  const Icon = feature.icon
  const [hoverPos, setHoverPos] = useState({ x: 50, y: 50, hovered: false })

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setHoverPos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      hovered: true,
    })
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
      whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.35, delay: index * 0.06 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoverPos((prev) => ({ ...prev, hovered: false }))}
      className="group relative overflow-hidden border-b border-r border-border bg-background p-8 transition-colors hover:bg-muted/25"
    >
      <div
        aria-hidden="true"
        style={{
          background: hoverPos.hovered
            ? `radial-gradient(240px circle at ${hoverPos.x}% ${hoverPos.y}%, color-mix(in oklch, var(--foreground) 7%, transparent), transparent 70%)`
            : undefined,
        }}
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
      />

      <div className="relative flex items-center justify-between">
        <div className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-foreground transition-transform duration-200 group-hover:scale-105 group-hover:border-foreground/30">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors group-hover:text-foreground">
          {feature.tag}
          <ArrowUpRight className="h-2.5 w-2.5 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
        </span>
      </div>

      <h3 className="relative mt-5 text-base font-medium tracking-tight text-foreground">
        {feature.title}
      </h3>
      <p className="relative mt-2 text-sm leading-relaxed text-muted-foreground">
        {feature.description}
      </p>
    </motion.div>
  )
}

export function FeaturesSection() {
  const prefersReducedMotion = useReducedMotion()

  return (
    <section id="features" className="border-b border-border">
      {/* Live horizontal capabilities ticker */}
      <div className="overflow-hidden border-b border-border bg-muted/25 py-3">
        <motion.div
          animate={prefersReducedMotion ? undefined : { x: ['0%', '-50%'] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
          className="flex w-max items-center gap-6 whitespace-nowrap font-mono text-xs text-muted-foreground"
        >
          {[...CAPABILITY_TICKER, ...CAPABILITY_TICKER].map((item, idx) => (
            <span key={`${item}-${idx}`} className="inline-flex items-center gap-6">
              <span className="inline-flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-foreground/50" aria-hidden="true" />
                {item}
              </span>
            </span>
          ))}
        </motion.div>
      </div>

      <div className="mx-auto max-w-6xl px-6 py-24 sm:py-28">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Capabilities
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Everything you need for daily work.
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            Three focused editors designed around speed, clarity, and your own data ownership.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 border-l border-t border-border sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <FeatureCard
              key={feature.title}
              feature={feature}
              index={index}
              prefersReducedMotion={prefersReducedMotion}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
