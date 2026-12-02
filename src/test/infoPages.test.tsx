import { fireEvent, render, screen } from '@testing-library/react'
import { MotionConfig } from 'motion/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { Footer } from '@/features/landing/components/Footer'
import { AboutPage } from '@/features/landing/pages/AboutPage'
import { ContactPage } from '@/features/landing/pages/ContactPage'
import { PrivacyPolicyPage } from '@/features/landing/pages/PrivacyPolicyPage'
import { TermsPage } from '@/features/landing/pages/TermsPage'

describe('Footer and public info pages', () => {
  it('displays Made in India with love badge and links in Footer', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    )

    expect(screen.getByText('swainOffice')).toBeInTheDocument()
    expect(screen.getByText('free web-based office')).toBeInTheDocument()
    expect(screen.getByText(/Made in India with/i)).toBeInTheDocument()
    expect(screen.getByLabelText('love')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'About Us' })).toHaveAttribute('href', '/about')
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy')
    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
    expect(screen.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact')
  })

  it('renders About, Privacy Policy, and Terms pages', () => {
    render(
      <MotionConfig reducedMotion="always">
        <MemoryRouter>
          <AboutPage />
          <PrivacyPolicyPage />
          <TermsPage />
        </MemoryRouter>
      </MotionConfig>,
    )

    expect(screen.getByRole('heading', { name: /Crafted for calm, focused work\./i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Terms of Service' })).toBeInTheDocument()
  })

  it('submits ContactPage form and shows confirmation', () => {
    render(
      <MotionConfig reducedMotion="always">
        <MemoryRouter>
          <ContactPage />
        </MemoryRouter>
      </MotionConfig>,
    )

    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Aarav' } })
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'aarav@gmail.com' } })
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Love the suite!' } })
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }))

    expect(screen.getByRole('status')).toHaveTextContent('Message sent')
  })
})
