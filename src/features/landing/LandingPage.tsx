import { CtaSection } from '@/features/landing/components/CtaSection'
import { DownloadSection } from '@/features/landing/components/DownloadSection'
import { FaqSection } from '@/features/landing/components/FaqSection'
import { FeaturesSection } from '@/features/landing/components/FeaturesSection'
import { Footer } from '@/features/landing/components/Footer'
import { FreePromoPopup } from '@/features/landing/components/FreePromoPopup'
import { GmailSignupPrompt } from '@/features/landing/components/GmailSignupPrompt'
import { HeroSection } from '@/features/landing/components/HeroSection'
import { Navbar } from '@/features/landing/components/Navbar'
import { ProductPreviewSection } from '@/features/landing/components/ProductPreviewSection'
import { WorkflowSection } from '@/features/landing/components/WorkflowSection'

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-foreground focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <Navbar />
      <GmailSignupPrompt />
      <FreePromoPopup />
      <main id="main-content">
        <HeroSection />
        <FeaturesSection />
        <ProductPreviewSection />
        <WorkflowSection />
        <DownloadSection />
        <FaqSection />
        <CtaSection />
      </main>
      <Footer />
    </div>
  )
}
