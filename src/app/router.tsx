import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Link, Outlet } from 'react-router'
import { CookieBanner } from '@/components/shared/CookieBanner'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import { PageLoader } from '@/components/shared/PageLoader'
import { Button } from '@/components/ui/button'
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { ProtectedRoute, PublicOnlyRoute } from '@/features/auth/RouteGuards'
import { SignupPage } from '@/features/auth/SignupPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { LandingPage } from '@/features/landing/LandingPage'
import { AboutPage } from '@/features/landing/pages/AboutPage'
import { ContactPage } from '@/features/landing/pages/ContactPage'
import { PrivacyPolicyPage } from '@/features/landing/pages/PrivacyPolicyPage'
import { TermsPage } from '@/features/landing/pages/TermsPage'
import { SettingsPage } from '@/features/settings/SettingsPage'

const DocEditor = lazy(() => import('@/features/editors/doc/DocEditorPage'))
const SheetEditor = lazy(() => import('@/features/editors/sheet/SheetEditorPage'))
const SlidesEditor = lazy(() => import('@/features/editors/slides/SlidesEditorPage'))

function withSuspense(node: ReactNode, label?: string) {
  return <Suspense fallback={<PageLoader label={label} />}>{node}</Suspense>
}

function RootLayout() {
  return (
    <ErrorBoundary>
      <Outlet />
      <CookieBanner />
    </ErrorBoundary>
  )
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <p className="font-mono text-xs text-muted-foreground">404</p>
      <h1 className="text-xl font-semibold tracking-tight">Page not found</h1>
      <Button asChild variant="outline" size="sm">
        <Link to="/">Back home</Link>
      </Button>
    </div>
  )
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/privacy', element: <PrivacyPolicyPage /> },
      { path: '/terms', element: <TermsPage /> },
      { path: '/contact', element: <ContactPage /> },
      {
        path: '/standalone/word',
        element: withSuspense(<DocEditor standalone />, 'Loading Word...'),
      },
      {
        path: '/standalone/excel',
        element: withSuspense(<SheetEditor standalone />, 'Loading Excel...'),
      },
      {
        path: '/standalone/ppt',
        element: withSuspense(<SlidesEditor standalone />, 'Loading PowerPoint...'),
      },
      {
        element: <PublicOnlyRoute />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/signup', element: <SignupPage /> },
          { path: '/forgot-password', element: <ForgotPasswordPage /> },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/settings', element: <SettingsPage /> },
          { path: '/doc/:id', element: withSuspense(<DocEditor />, 'Loading document...') },
          { path: '/sheet/:id', element: withSuspense(<SheetEditor />, 'Loading spreadsheet...') },
          {
            path: '/slides/:id',
            element: withSuspense(<SlidesEditor />, 'Loading presentation...'),
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
