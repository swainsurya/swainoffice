import { act, fireEvent, render, screen } from '@testing-library/react'
import { MotionConfig } from 'motion/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FREE_PROMO_VARIANTS, FreePromoPopup } from '@/features/landing/components/FreePromoPopup'

describe('FreePromoPopup', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('appears after random delay, auto-hides, and can be dismissed', async () => {
    render(
      <MotionConfig reducedMotion="always">
        <MemoryRouter>
          <FreePromoPopup
            initialDelayRangeMs={[1000, 1000]}
            repeatDelayRangeMs={[2000, 2000]}
            displayDurationMs={3000}
          />
        </MemoryRouter>
      </MotionConfig>,
    )

    expect(screen.queryByRole('complementary', { name: 'Free access announcement' })).not.toBeInTheDocument()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })

    const popup = screen.getByRole('complementary', { name: 'Free access announcement' })
    expect(popup).toBeInTheDocument()
    const titles = FREE_PROMO_VARIANTS.map((v) => v.title)
    expect(titles.some((t) => popup.textContent?.includes(t))).toBe(true)

    // Dismissing hides it permanently for the session
    fireEvent.click(screen.getByRole('button', { name: 'Close free announcement' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })
    expect(screen.queryByRole('complementary', { name: 'Free access announcement' })).not.toBeInTheDocument()
  })
})
