import { Check, FileText, Highlighter, Play, Presentation, Save, Table2 } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

type EditorTab = 'docs' | 'sheets' | 'slides'

const tabs: { id: EditorTab; label: string; icon: typeof FileText; subtitle: string }[] = [
  {
    id: 'docs',
    label: 'Docs',
    icon: FileText,
    subtitle: 'Interactive formatting, tables, Find & Replace, and .doc / PDF export',
  },
  {
    id: 'sheets',
    label: 'Sheets',
    icon: Table2,
    subtitle: 'Live formula recalculation, multi-sheet grids, and CSV import/export',
  },
  {
    id: 'slides',
    label: 'Slides',
    icon: Presentation,
    subtitle: 'Layouts, themes, transitions, shapes, and full-screen present mode',
  },
]

function DocsPreview() {
  const [bold, setBold] = useState(true)
  const [italic, setItalic] = useState(false)
  const [highlighted, setHighlighted] = useState(false)
  const [centered, setCentered] = useState(false)
  const [savedState, setSavedState] = useState<'saved' | 'unsaved'>('saved')
  const [docNote, setDocNote] = useState(
    'Every document supports rich styles, mergeable tables, headers & footers, and instant .doc or PDF export.',
  )

  const toggleFormat = (fn: () => void) => {
    fn()
    setSavedState('unsaved')
  }

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-4 py-2 text-xs text-muted-foreground">
        <span className="rounded border border-border bg-muted/50 px-2 py-0.5 font-medium text-foreground">
          Heading 1
        </span>
        <button
          type="button"
          onClick={() => toggleFormat(() => setBold((b) => !b))}
          aria-pressed={bold}
          className={cn(
            'rounded px-2 py-0.5 font-semibold transition-colors',
            bold ? 'bg-foreground text-background' : 'hover:bg-accent hover:text-foreground',
          )}
        >
          B
        </button>
        <button
          type="button"
          onClick={() => toggleFormat(() => setItalic((i) => !i))}
          aria-pressed={italic}
          className={cn(
            'rounded px-2 py-0.5 italic transition-colors',
            italic ? 'bg-foreground text-background' : 'hover:bg-accent hover:text-foreground',
          )}
        >
          I
        </button>
        <button
          type="button"
          onClick={() => toggleFormat(() => setHighlighted((h) => !h))}
          aria-pressed={highlighted}
          aria-label="Toggle highlight"
          className={cn(
            'inline-flex items-center gap-1 rounded px-2 py-0.5 transition-colors',
            highlighted ? 'bg-amber-300 text-neutral-900' : 'hover:bg-accent hover:text-foreground',
          )}
        >
          <Highlighter className="h-3 w-3" />
          Highlight
        </button>
        <button
          type="button"
          onClick={() => toggleFormat(() => setCentered((c) => !c))}
          aria-pressed={centered}
          className={cn(
            'rounded px-2 py-0.5 transition-colors',
            centered ? 'bg-foreground text-background' : 'hover:bg-accent hover:text-foreground',
          )}
        >
          {centered ? 'Center' : 'Left'}
        </button>

        <button
          type="button"
          onClick={() => setSavedState('saved')}
          className={cn(
            'ml-auto inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 font-mono text-[11px] transition-colors',
            savedState === 'unsaved'
              ? 'border-foreground bg-foreground text-background'
              : 'border-border bg-background text-muted-foreground',
          )}
        >
          {savedState === 'saved' ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
              Saved
            </>
          ) : (
            <>
              <Save className="h-3 w-3" />
              Save changes
            </>
          )}
        </button>
      </div>

      <div className={cn('mx-auto w-full max-w-2xl px-8 py-8 text-left', centered && 'text-center')}>
        <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          Try clicking the toolbar above
        </p>
        <h4
          className={cn(
            'mt-2 text-2xl tracking-tight text-foreground transition-all',
            bold ? 'font-semibold' : 'font-normal',
            italic && 'italic',
          )}
        >
          <span className={cn(highlighted && 'rounded bg-amber-200 px-1 text-neutral-950')}>
            Architecture &amp; Office Suite
          </span>
        </h4>
        <textarea
          rows={2}
          aria-label="Interactive document preview text"
          value={docNote}
          onChange={(e) => {
            setDocNote(e.target.value)
            setSavedState('unsaved')
          }}
          className={cn(
            'mt-3 w-full resize-none rounded-md border border-transparent bg-transparent p-1 text-sm leading-relaxed text-muted-foreground transition-colors hover:border-border focus:border-ring focus:bg-background focus:text-foreground focus:outline-none',
            centered && 'text-center',
          )}
        />
        <div className="mt-4 overflow-hidden rounded-md border border-border">
          <div className="grid grid-cols-3 border-b border-border bg-muted/40 px-3 py-2 text-xs font-medium text-foreground">
            <span>Module</span>
            <span>Format</span>
            <span>Export</span>
          </div>
          <div className="grid grid-cols-3 border-b border-border px-3 py-2 text-xs text-muted-foreground">
            <span>Docs</span>
            <span>Rich Word JSON</span>
            <span>.doc · .pdf · .html</span>
          </div>
          <div className="grid grid-cols-3 px-3 py-2 text-xs text-muted-foreground">
            <span>Slides</span>
            <span>Vector Canvas</span>
            <span>.png · .pdf · .json</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function SheetsPreview() {
  const columns = ['A', 'B', 'C', 'D']
  const [quantities, setQuantities] = useState<[number, number, number]>([1, 12, 5])
  const unitCosts = [12, 8, 2.5]
  const names = ['Domain', 'Hosting', 'Storage']

  const totals = quantities.map((q, i) => q * unitCosts[i])
  const grandTotal = totals.reduce((acc, v) => acc + v, 0)

  const adjustQty = (idx: number, delta: number) => {
    setQuantities((prev) => {
      const next = [...prev] as [number, number, number]
      next[idx] = Math.max(0, next[idx] + delta)
      return next
    })
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4 py-2 font-mono text-xs text-muted-foreground">
        <span className="rounded border border-border bg-muted/50 px-2 py-0.5 text-foreground">
          D5
        </span>
        <span className="text-foreground">=SUM(D2:D4)</span>
        <span className="ml-auto text-[11px]">Click + / - to recalculate</span>
      </div>
      <div className="overflow-x-auto p-6">
        <table className="w-full border-collapse text-left font-mono text-xs">
          <thead>
            <tr>
              <th className="w-10 border border-border bg-muted/40 px-2 py-1.5 text-center text-muted-foreground" />
              {columns.map((col) => (
                <th
                  key={col}
                  className="border border-border bg-muted/40 px-3 py-1.5 font-medium text-muted-foreground"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-border bg-muted/20 px-2 py-1.5 text-center text-muted-foreground">
                1
              </td>
              <td className="border border-border px-3 py-1.5 font-medium text-foreground">Item</td>
              <td className="border border-border px-3 py-1.5 font-medium text-foreground">
                Quantity
              </td>
              <td className="border border-border px-3 py-1.5 font-medium text-foreground">
                Unit Cost
              </td>
              <td className="border border-border px-3 py-1.5 font-medium text-foreground">Total</td>
            </tr>
            {names.map((name, idx) => (
              <tr key={name}>
                <td className="border border-border bg-muted/20 px-2 py-1.5 text-center text-muted-foreground">
                  {idx + 2}
                </td>
                <td className="border border-border px-3 py-1.5 text-muted-foreground">{name}</td>
                <td className="border border-border px-3 py-1.5 text-foreground">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Decrease ${name} quantity`}
                      onClick={() => adjustQty(idx, -1)}
                      className="flex h-5 w-5 items-center justify-center rounded border border-border bg-muted/40 hover:bg-accent"
                    >
                      -
                    </button>
                    <span className="w-5 text-center">{quantities[idx]}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${name} quantity`}
                      onClick={() => adjustQty(idx, 1)}
                      className="flex h-5 w-5 items-center justify-center rounded border border-border bg-muted/40 hover:bg-accent"
                    >
                      +
                    </button>
                  </div>
                </td>
                <td className="border border-border px-3 py-1.5 text-muted-foreground">
                  ${unitCosts[idx].toFixed(2)}
                </td>
                <td className="border border-border px-3 py-1.5 font-medium text-foreground">
                  ${totals[idx].toFixed(2)}
                </td>
              </tr>
            ))}
            <tr>
              <td className="border border-border bg-muted/20 px-2 py-1.5 text-center text-muted-foreground">
                5
              </td>
              <td className="border border-border px-3 py-1.5 text-muted-foreground">Summary</td>
              <td className="border border-border px-3 py-1.5 text-muted-foreground" />
              <td className="border border-border px-3 py-1.5 text-muted-foreground" />
              <td className="border border-border bg-foreground/5 px-3 py-1.5 font-semibold text-foreground">
                ${grandTotal.toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

const SLIDE_PREVIEW_ITEMS = [
  {
    num: 1,
    tag: 'SLIDE 01 · TITLE',
    title: 'Minimalist Deck',
    body: 'Double-click text, drag shapes, apply themes, and present with transitions.',
  },
  {
    num: 2,
    tag: 'SLIDE 02 · LAYOUTS',
    title: '6 Built-in Layouts',
    body: 'Title Slide, Two-Column, Comparison, Section Header, and custom tables.',
  },
  {
    num: 3,
    tag: 'SLIDE 03 · EXPORT',
    title: 'Present & Export',
    body: 'Run fullscreen F5 presentations with speaker notes or export PNG & PDF.',
  },
]

const PREVIEW_THEMES = [
  { id: 'light', label: 'Light', bg: 'bg-background text-foreground', pill: 'bg-foreground/80' },
  { id: 'dark', label: 'Obsidian', bg: 'bg-neutral-950 text-white', pill: 'bg-white/80' },
  { id: 'ocean', label: 'Ocean', bg: 'bg-blue-50 text-slate-900', pill: 'bg-blue-600' },
  { id: 'royal', label: 'Royal', bg: 'bg-indigo-950 text-indigo-50', pill: 'bg-indigo-400' },
] as const

function SlidesPreview() {
  const [slideIndex, setSlideIndex] = useState(0)
  const [themeId, setThemeId] = useState<(typeof PREVIEW_THEMES)[number]['id']>('light')
  const [autoPlay, setAutoPlay] = useState(false)

  useEffect(() => {
    if (!autoPlay) return
    const timer = setInterval(() => {
      setSlideIndex((i) => (i + 1) % SLIDE_PREVIEW_ITEMS.length)
    }, 1800)
    return () => clearInterval(timer)
  }, [autoPlay])

  const currentSlide = SLIDE_PREVIEW_ITEMS[slideIndex]
  const currentTheme = PREVIEW_THEMES.find((t) => t.id === themeId) ?? PREVIEW_THEMES[0]

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 text-xs">
        <div className="flex items-center gap-1.5">
          {PREVIEW_THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeId(t.id)}
              className={cn(
                'rounded border px-2 py-0.5 text-[11px] transition-colors',
                themeId === t.id
                  ? 'border-foreground bg-foreground text-background'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setAutoPlay((p) => !p)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-[11px] transition-colors',
            autoPlay
              ? 'border-foreground bg-foreground text-background'
              : 'border-border bg-background text-muted-foreground hover:text-foreground',
          )}
        >
          <Play className="h-3 w-3" />
          {autoPlay ? 'Playing' : 'Auto-play slides'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr]">
        <div className="flex gap-2 border-b border-border p-3 sm:flex-col sm:border-b-0 sm:border-r">
          {SLIDE_PREVIEW_ITEMS.map((item, idx) => (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                setAutoPlay(false)
                setSlideIndex(idx)
              }}
              className={cn(
                'flex aspect-video w-24 shrink-0 items-center justify-center rounded border text-xs font-mono transition-colors sm:w-full',
                idx === slideIndex
                  ? 'border-foreground bg-muted/60 font-semibold text-foreground'
                  : 'border-border bg-background text-muted-foreground hover:border-foreground/40',
              )}
            >
              0{item.num}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-center p-6 sm:p-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentSlide.num}-${themeId}`}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22 }}
              className={cn(
                'flex aspect-video w-full max-w-lg flex-col justify-between rounded-lg border border-border p-6 shadow-sm transition-colors',
                currentTheme.bg,
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] opacity-65">{currentSlide.tag}</span>
                <span className={cn('h-2.5 w-2.5 rounded-full', currentTheme.pill)} />
              </div>
              <div>
                <h4 className="text-xl font-semibold tracking-tight sm:text-2xl">
                  {currentSlide.title}
                </h4>
                <p className="mt-1.5 text-xs opacity-75 sm:text-sm">{currentSlide.body}</p>
              </div>
              <div className="flex gap-2">
                <div className={cn('h-2 w-16 rounded-full', currentTheme.pill)} />
                <div className="h-2 w-8 rounded-full bg-current opacity-20" />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

export function ProductPreviewSection() {
  const [activeTab, setActiveTab] = useState<EditorTab>('docs')
  const prefersReducedMotion = useReducedMotion()

  return (
    <section id="preview" className="border-b border-border py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Interactive Preview
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Try all three editors right here.
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Editor previews"
            className="inline-flex w-fit rounded-lg border border-border bg-muted/40 p-1"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`panel-${tab.id}`}
                  id={`tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'relative inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="preview-tab-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-md border border-border bg-background shadow-xs"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-8 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2.5">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full border border-border bg-background" />
              <span className="h-2.5 w-2.5 rounded-full border border-border bg-background" />
              <span className="h-2.5 w-2.5 rounded-full border border-border bg-background" />
            </div>
            <span className="font-mono text-xs text-muted-foreground">
              {tabs.find((t) => t.id === activeTab)?.subtitle}
            </span>
            <span className="w-10" aria-hidden="true" />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              role="tabpanel"
              id={`panel-${activeTab}`}
              aria-labelledby={`tab-${activeTab}`}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="min-h-[320px]"
            >
              {activeTab === 'docs' && <DocsPreview />}
              {activeTab === 'sheets' && <SheetsPreview />}
              {activeTab === 'slides' && <SlidesPreview />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
