import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GmailSignupPrompt } from '@/features/landing/components/GmailSignupPrompt'
import { useAuthStore } from '@/stores/authStore'

const mockSignInWithGoogle = vi.fn()

vi.mock('@/features/auth/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/auth/authService')>()
  return {
    ...actual,
    signInWithGoogle: () => mockSignInWithGoogle(),
  }
})

function setScrollY(value: number) {
  Object.defineProperty(window, 'scrollY', {
    writable: true,
    configurable: true,
    value,
  })
}

describe('GmailSignupPrompt', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    setScrollY(0)
    mockSignInWithGoogle.mockReset()
    useAuthStore.setState({
      user: null,
      loading: false,
      initialized: true,
      error: null,
    })
  })

  it('stays hidden at top of page and appears automatically when a new user scrolls', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <GmailSignupPrompt />
      </MemoryRouter>,
    )

    expect(screen.queryByRole('complementary', { name: 'Gmail sign-up suggestion' })).not.toBeInTheDocument()

    act(() => {
      setScrollY(140)
      fireEvent.scroll(window)
    })

    expect(screen.getByRole('complementary', { name: 'Gmail sign-up suggestion' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Continue with Gmail \/ Google/i })).toBeInTheDocument()
  })

  it('does not appear for already authenticated users when scrolling', () => {
    useAuthStore.setState({
      user: {
        uid: 'u1',
        email: 'user@gmail.com',
        displayName: 'Alex',
        photoURL: null,
        emailVerified: true,
        providerIds: ['google.com'],
      },
    })

    render(
      <MemoryRouter initialEntries={['/']}>
        <GmailSignupPrompt />
      </MemoryRouter>,
    )

    act(() => {
      setScrollY(200)
      fireEvent.scroll(window)
    })

    expect(screen.queryByRole('complementary', { name: 'Gmail sign-up suggestion' })).not.toBeInTheDocument()
  })

  it('dismisses and remembers dismissal for the session', async () => {
    setScrollY(120)
    render(
      <MemoryRouter initialEntries={['/']}>
        <GmailSignupPrompt />
      </MemoryRouter>,
    )

    expect(screen.getByRole('complementary', { name: 'Gmail sign-up suggestion' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss Gmail sign-up prompt' }))

    await waitFor(() => {
      expect(screen.queryByRole('complementary', { name: 'Gmail sign-up suggestion' })).not.toBeInTheDocument()
    })
    expect(window.sessionStorage.getItem('swainoffice_gmail_prompt_dismissed')).toBe('1')
  })

  it('triggers Google sign-up and navigates to dashboard when clicked', async () => {
    mockSignInWithGoogle.mockResolvedValue({ uid: 'u1' })
    setScrollY(120)

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<GmailSignupPrompt />} />
          <Route path="/dashboard" element={<div>Dashboard Home</div>} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: /Continue with Gmail \/ Google/i }))

    await waitFor(() => {
      expect(mockSignInWithGoogle).toHaveBeenCalledTimes(1)
      expect(screen.getByText('Dashboard Home')).toBeInTheDocument()
    })
  })
})
