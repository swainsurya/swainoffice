import { Link } from 'react-router'
import { InfoPageLayout } from '@/features/landing/components/InfoPageLayout'

export function TermsPage() {
  return (
    <InfoPageLayout
      eyebrow="Legal"
      title="Terms of Service"
      subtitle="The terms that govern your use of the swainOffice web application."
      updatedAt="December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">1. Acceptance of Terms</h2>
        <p>
          By creating an account or using swainOffice, you agree to these Terms of Service and our{' '}
          <Link to="/privacy" className="font-medium text-foreground underline underline-offset-4">
            Privacy Policy
          </Link>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">2. Your Content</h2>
        <p>
          You retain full ownership and intellectual property rights over all documents,
          spreadsheets, and presentations you create or upload in swainOffice. You are responsible
          for maintaining backups of critical files using the built-in export options (.doc, .pdf,
          .csv, .png, .json).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">3. Acceptable Use</h2>
        <p>
          You agree not to misuse the service, attempt unauthorized access to other users&apos;
          accounts or Firestore records, or use automated tools to disrupt service availability.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">4. Service Availability</h2>
        <p>
          swainOffice is provided on an &ldquo;as-is&rdquo; and &ldquo;as-available&rdquo; basis.
          We continuously improve features and reliability and may update or discontinue parts of
          the service with reasonable notice.
        </p>
      </section>
    </InfoPageLayout>
  )
}
