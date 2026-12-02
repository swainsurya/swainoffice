import { fireEvent, render, screen } from '@testing-library/react'
import { MotionConfig } from 'motion/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DownloadSection } from '@/features/landing/components/DownloadSection'

describe('DownloadSection', () => {
  beforeEach(() => {
    class MockIntersectionObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    globalThis.IntersectionObserver =
      MockIntersectionObserver as unknown as typeof IntersectionObserver
  })

  it('lets Windows users choose which .exe to download (Word, Excel, PowerPoint, or All 3)', () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    render(
      <MotionConfig reducedMotion="always">
        <DownloadSection />
      </MotionConfig>,
    )

    fireEvent.click(screen.getByRole('tab', { name: /Windows/i }))
    expect(screen.getByText(/What do you want to download\?/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Download Suite Installer \(\.exe\)/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: /^Word/i }))
    expect(screen.getByRole('button', { name: /Download Word \(\.exe\)/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: /^Excel/i }))
    const excelBtn = screen.getByRole('button', { name: /Download Excel \(\.exe\)/i })
    expect(excelBtn).toBeInTheDocument()
    fireEvent.click(excelBtn)
    expect(clickSpy).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('radio', { name: /^PowerPoint/i }))
    expect(screen.getByRole('button', { name: /Download PowerPoint \(\.exe\)/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: /^All 3 Apps/i }))
    expect(screen.getByRole('button', { name: /Download All 3 Apps \(\.exe\)/i })).toBeInTheDocument()

    clickSpy.mockRestore()
  })

  it('switches between Windows, macOS, and Linux and opens install guide', () => {
    render(
      <MotionConfig reducedMotion="always">
        <DownloadSection />
      </MotionConfig>,
    )

    fireEvent.click(screen.getByRole('tab', { name: /macOS/i }))
    expect(screen.getByRole('button', { name: /Install for macOS/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Download \.webloc shortcut/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: /Linux/i }))
    expect(screen.getByRole('button', { name: /Install for Linux/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Install for Linux/i }))
    expect(screen.getByText('Install swainOffice on Linux')).toBeInTheDocument()
  })
})
