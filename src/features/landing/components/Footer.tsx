import { Heart } from 'lucide-react'
import { Link } from 'react-router'
import { BrandLogo } from '@/components/shared/BrandLogo'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="bg-background py-12">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-6 md:flex-row md:items-center">
        <div className="flex flex-col gap-2">
          <BrandLogo size="sm" />
          <p className="text-xs text-muted-foreground">
            Minimal online office suite for documents, spreadsheets, and presentations.
          </p>
        </div>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground"
        >
          <a href="/#features" className="transition-colors hover:text-foreground">
            Features
          </a>
          <a href="/#preview" className="transition-colors hover:text-foreground">
            Preview
          </a>
          <a href="/#download-pc" className="transition-colors hover:text-foreground">
            Download for PC
          </a>
          <a href="/#faq" className="transition-colors hover:text-foreground">
            FAQ
          </a>
          <Link to="/about" className="transition-colors hover:text-foreground">
            About Us
          </Link>
          <Link to="/privacy" className="transition-colors hover:text-foreground">
            Privacy Policy
          </Link>
          <Link to="/terms" className="transition-colors hover:text-foreground">
            Terms
          </Link>
          <Link to="/contact" className="transition-colors hover:text-foreground">
            Contact
          </Link>
          <Link to="/login" className="transition-colors hover:text-foreground">
            Log in
          </Link>
          <Link to="/signup" className="transition-colors hover:text-foreground">
            Sign up
          </Link>
        </nav>
      </div>

      <div className="mx-auto mt-8 flex max-w-6xl flex-col items-start justify-between gap-3 border-t border-border px-6 pt-6 sm:flex-row sm:items-center">
        <p className="text-xs text-muted-foreground">
          &copy; {CURRENT_YEAR} swainOffice. All rights reserved.
        </p>
        <p className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
          <span>Made in India with</span>
          <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" aria-label="love" />
        </p>
      </div>
    </footer>
  )
}
