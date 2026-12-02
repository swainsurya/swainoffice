import { ArrowRight, FileText, Heart, Lock, Presentation, Table2 } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { InfoPageLayout } from '@/features/landing/components/InfoPageLayout'

export function AboutPage() {
  return (
    <InfoPageLayout
      eyebrow="About Us"
      title="Crafted for calm, focused work."
      subtitle="swainOffice is a modern, minimal online office suite built in India—bringing documents, spreadsheets, and presentations together without clutter."
    >
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Our Mission</h2>
        <p>
          Traditional office suites are bloated with menus you rarely use and slow to load. We
          designed swainOffice to give students, creators, and teams a fast, distraction-free
          workspace right in the browser with familiar MS Word, Spreadsheet, and PowerPoint tools.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <FileText className="h-5 w-5 text-foreground" />
          <h3 className="mt-3 text-sm font-semibold text-foreground">Word Documents</h3>
          <p className="mt-1 text-xs">
            Full formatting ribbon, tables, checklists, Find &amp; Replace, and .doc / PDF export.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <Table2 className="h-5 w-5 text-foreground" />
          <h3 className="mt-3 text-sm font-semibold text-foreground">Spreadsheets</h3>
          <p className="mt-1 text-xs">
            Multi-sheet grids with formulas, sorting, filtering, and instant CSV import/export.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <Presentation className="h-5 w-5 text-foreground" />
          <h3 className="mt-3 text-sm font-semibold text-foreground">Presentations</h3>
          <p className="mt-1 text-xs">
            Built-in layouts, 8 themes, shapes, tables, speaker notes, and fullscreen Present Mode.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <Lock className="h-4 w-4" />
          Privacy &amp; Data Ownership
        </h2>
        <p>
          Every file you create is stored in Cloud Firestore under strict owner-only security rules.
          Only your authenticated account can read, edit, or delete your documents.
        </p>
      </section>

      <section className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 sm:flex-row sm:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
            Made in India with
            <Heart className="h-4 w-4 fill-rose-500 text-rose-500" aria-label="love" />
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Start creating documents, spreadsheets, and decks in seconds.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild size="sm">
            <Link to="/signup">
              Get started
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/contact">Contact us</Link>
          </Button>
        </div>
      </section>
    </InfoPageLayout>
  )
}
