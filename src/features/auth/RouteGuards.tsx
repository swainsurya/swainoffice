import { Navigate, Outlet, useLocation } from 'react-router'
import { PageLoader } from '@/components/shared/PageLoader'
import { useAuthStore } from '@/stores/authStore'

export function ProtectedRoute() {
  const user = useAuthStore((s) => s.user)
  const loading = useAuthStore((s) => s.loading)
  const initialized = useAuthStore((s) => s.initialized)
  const location = useLocation()

  if (!initialized || loading) {
    return <PageLoader label="Checking session..." />
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

export function PublicOnlyRoute() {
  const user = useAuthStore((s) => s.user)
  const loading = useAuthStore((s) => s.loading)
  const initialized = useAuthStore((s) => s.initialized)

  if (!initialized || loading) {
    return <PageLoader label="Loading..." />
  }

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
