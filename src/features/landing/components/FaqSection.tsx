import { Plus } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

const faqs = [
  {
    question: 'What file types does swainOffice support?',
    answer:
      'swainOffice includes three native editors: rich-text Documents (with PDF export), formula-enabled Spreadsheets (with CSV import and export), and canvas-based Presentations (with full-screen present mode).',
  },
  {
    question: 'How is my data stored and protected?',
    answer:
      'Your files are stored in Cloud Firestore under strict owner-only security rules, meaning only your authenticated account can read or write your documents. Large files are automatically split into chunks to stay within Firestore limits.',
  },
  {
    question: 'How does authentication work?',
    answer:
      'You can sign in with Google, GitHub, or email and password with verification and reset flows. Sessions are managed directly by Firebase Authentication without storing tokens in cookies.',
  },
  {
    question: 'Can I use swainOffice in dark mode?',
    answer:
      'Yes. You can switch between Light, Dark, and System themes from the navigation bar, and your preference is remembered across visits.',
  },
]

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)
  const prefersReducedMotion = useReducedMotion()

  return (
    <section id="faq" className="border-b border-border py-24 sm:py-32">
      <div className="mx-auto max-w-3xl px-6">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">FAQ</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Common questions
        </h2>

        <div className="mt-10 divide-y divide-border border-y border-border">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx
            const panelId = `faq-panel-${idx}`
            const buttonId = `faq-button-${idx}`
            return (
              <div key={faq.question}>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left text-sm font-medium text-foreground transition-colors hover:text-foreground/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base"
                >
                  <span>{faq.question}</span>
                  <Plus
                    className={cn(
                      'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
                      isOpen && 'rotate-45 text-foreground',
                    )}
                    aria-hidden="true"
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <p className="pb-5 text-sm leading-relaxed text-muted-foreground">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
