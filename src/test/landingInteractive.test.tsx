import { fireEvent, render, screen } from '@testing-library/react'
import { MotionConfig } from 'motion/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { ProductPreviewSection } from '@/features/landing/components/ProductPreviewSection'
import { WorkflowSection } from '@/features/landing/components/WorkflowSection'

describe('Interactive landing sections', () => {
  beforeEach(() => {
    class MockIntersectionObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    globalThis.IntersectionObserver =
      MockIntersectionObserver as unknown as typeof IntersectionObserver
  })

  it('lets visitors edit formatting and save in the live Docs preview', () => {
    render(
      <MotionConfig reducedMotion="always">
        <ProductPreviewSection />
      </MotionConfig>,
    )

    expect(screen.getByText('Saved')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Toggle highlight' }))
    expect(screen.getByRole('button', { name: /Save changes/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Save changes/i }))
    expect(screen.getByText('Saved')).toBeInTheDocument()
  })

  it('recalculates formulas live in the Sheets preview', async () => {
    render(
      <MotionConfig reducedMotion="always">
        <ProductPreviewSection />
      </MotionConfig>,
    )

    fireEvent.click(screen.getByRole('tab', { name: /Sheets/i }))
    expect(await screen.findByText('$120.50')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Increase Domain quantity' }))
    expect(screen.getByText('$132.50')).toBeInTheDocument()
  })

  it('switches shortcut details in WorkflowSection', () => {
    render(
      <MotionConfig reducedMotion="always">
        <WorkflowSection />
      </MotionConfig>,
    )

    fireEvent.click(screen.getByRole('button', { name: /F5/i }))
    expect(
      screen.getByText(/Launches fullscreen slide show with transitions and speaker notes\./i),
    ).toBeInTheDocument()
  })
})
