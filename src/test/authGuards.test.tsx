import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { ProtectedRoute, PublicOnlyRoute } from '@/features/auth/RouteGuards'
import { useAuthStore } from '@/stores/authStore'

describe('Auth Route Guards', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      loading: false,
      initialized: true,
      error: null,
    })
  })

  it('shows loading state while auth is initializing', () => {
    useAuthStore.setState({ initialized: false, loading: true })

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Dashboard Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('Checking session...')
    expect(screen.queryByText('Dashboard Content')).not.toBeInTheDocument()
  })

  it('redirects unauthenticated users from ProtectedRoute to /login', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Dashboard Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Login Page')).toBeInTheDocument()
    expect(screen.queryByText('Dashboard Content')).not.toBeInTheDocument()
  })

  it('renders ProtectedRoute content when authenticated', () => {
    useAuthStore.setState({
      user: {
        uid: 'user-1',
        email: 'alex@example.com',
        displayName: 'Alex',
        photoURL: null,
        emailVerified: true,
        providerIds: ['password'],
      },
    })

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Dashboard Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Dashboard Content')).toBeInTheDocument()
  })

  it('redirects authenticated users from PublicOnlyRoute to /dashboard', () => {
    useAuthStore.setState({
      user: {
        uid: 'user-1',
        email: 'alex@example.com',
        displayName: 'Alex',
        photoURL: null,
        emailVerified: true,
        providerIds: ['password'],
      },
    })

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/dashboard" element={<div>Dashboard Content</div>} />
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<div>Login Page</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Dashboard Content')).toBeInTheDocument()
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument()
  })
})
