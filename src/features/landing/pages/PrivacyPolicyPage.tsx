import { Link } from 'react-router'
import { InfoPageLayout } from '@/features/landing/components/InfoPageLayout'

export function PrivacyPolicyPage() {
  return (
    <InfoPageLayout
      eyebrow="Legal"
      title="Privacy Policy"
      subtitle="How swainOffice handles your account information, documents, and browser preferences."
      updatedAt="December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">1. Information We Collect</h2>
        <p>
          When you sign up with Google/Gmail, GitHub, or email and password, Firebase
          Authentication stores your basic account identifiers (user ID, email address, display
          name, and optional profile photo URL) so we can authenticate your sessions.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">2. Your Documents &amp; Files</h2>
        <p>
          Documents, spreadsheets, and presentations you create are stored in Google Cloud
          Firestore tied exclusively to your user ID (`ownerId`). Access is enforced by Firestore
          security rules so other users cannot read or modify your files.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">3. Cookies &amp; Local Storage</h2>
        <p>
          swainOffice does not use advertising or third-party tracking cookies. We only use
          essential preference cookies (`swainoffice_theme` and `swainoffice_consent`) to remember
          your Light/Dark theme and cookie consent choice, plus session storage for UI prompts.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">4. Data Retention &amp; Deletion</h2>
        <p>
          You can move any file to Trash or permanently delete it from your Dashboard at any time.
          Permanently deleting a file removes both its metadata and stored content chunks from
          Cloud Firestore.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">5. Contact</h2>
        <p>
          Questions about privacy? Reach out via our{' '}
          <Link to="/contact" className="font-medium text-foreground underline underline-offset-4">
            Contact page
          </Link>
          .
        </p>
      </section>
    </InfoPageLayout>
  )
}
