import { ArrowLeft, CheckCircle2, Loader2, LogOut, MailWarning, Monitor, Moon, Sun } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { BrandLogo } from '@/components/shared/BrandLogo'
import { Button } from '@/components/ui/button'
import { logout, resendVerificationEmail, updateUserDisplayName } from '@/features/auth/authService'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { useUiStore, type ThemeMode } from '@/stores/uiStore'

export function SettingsPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const theme = useUiStore((s) => s.theme)
  const setTheme = useUiStore((s) => s.setTheme)
  const cookieConsent = useUiStore((s) => s.cookieConsent)
  const setCookieConsent = useUiStore((s) => s.setCookieConsent)

  const [displayName, setDisplayName] = useState(user?.displayName ?? '')
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileMessage, setProfileMessage] = useState<string | null>(null)
  const [sendingVerification, setSendingVerification] = useState(false)
  const [verificationSent, setVerificationSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setProfileMessage(null)
    setSavingProfile(true)
    try {
      await updateUserDisplayName(displayName)
      if (user) {
        setUser({ ...user, displayName: displayName.trim() })
      }
      setProfileMessage('Profile updated.')
      toast.success('Profile updated')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update profile.'
      setError(message)
      toast.error(message)
    } finally {
      setSavingProfile(false)
    }
  }

  const handleResendVerification = async () => {
    setError(null)
    setSendingVerification(true)
    try {
      await resendVerificationEmail()
      setVerificationSent(true)
      toast.success('Verification email sent')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not send verification email.'
      setError(message)
      toast.error(message)
    } finally {
      setSendingVerification(false)
    }
  }

  const handleSignOut = async () => {
    await logout()
    toast.success('Signed out')
    navigate('/login', { replace: true })
  }

  const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ]

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Button asChild variant="ghost" size="sm" className="h-8 px-2">
              <Link to="/dashboard">
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                Dashboard
              </Link>
            </Button>
            <span className="h-4 w-px bg-border" />
            <BrandLogo size="sm" />
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Sign out
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-8 px-6 py-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Profile &amp; Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your account details, theme preferences, and privacy settings.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive"
          >
            {error}
          </div>
        )}

        {/* Profile section */}
        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-medium">Profile</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Your display name and account verification status.
          </p>

          <form onSubmit={handleSaveProfile} className="mt-5 max-w-md space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="settings-email" className="block text-xs font-medium">
                Email
              </label>
              <input
                id="settings-email"
                type="email"
                disabled
                value={user?.email ?? ''}
                className="h-9 w-full rounded-md border border-border bg-muted/50 px-3 text-sm text-muted-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="settings-name" className="block text-xs font-medium">
                Display name
              </label>
              <input
                id="settings-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="flex items-center gap-3">
              <Button type="submit" size="sm" disabled={savingProfile}>
                {savingProfile && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
                Save profile
              </Button>
              {profileMessage && (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-foreground" />
                  {profileMessage}
                </span>
              )}
            </div>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
            <div className="flex items-center gap-2.5 text-xs">
              {user?.emailVerified ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-foreground" />
                  <span>Email verified</span>
                </>
              ) : (
                <>
                  <MailWarning className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Email not verified yet</span>
                </>
              )}
            </div>
            {!user?.emailVerified && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={sendingVerification || verificationSent}
                onClick={handleResendVerification}
              >
                {sendingVerification && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                {verificationSent ? 'Verification email sent' : 'Resend verification'}
              </Button>
            )}
          </div>
        </section>

        {/* Appearance section */}
        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-medium">Appearance</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Choose how swainOffice looks. Stored in a preference cookie.
          </p>

          <div className="mt-4 grid max-w-md grid-cols-3 gap-2">
            {themeOptions.map((opt) => {
              const Icon = opt.icon
              const active = theme === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setTheme(opt.value)
                    toast.success(`Theme set to ${opt.label}`)
                  }}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              )
            })}
          </div>
        </section>

        {/* Privacy / Cookies section */}
        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-medium">Cookie preferences</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Authentication sessions are managed by Firebase. Cookies are only used for theme and
            consent preferences.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={cookieConsent === 'accepted' ? 'default' : 'outline'}
              onClick={() => {
                setCookieConsent('accepted')
                toast.success('Cookie preferences saved')
              }}
            >
              Accept preferences
            </Button>
            <Button
              type="button"
              size="sm"
              variant={cookieConsent === 'essential' ? 'default' : 'outline'}
              onClick={() => {
                setCookieConsent('essential')
                toast.success('Updated to essential cookies only')
              }}
            >
              Essential only
            </Button>
          </div>
        </section>
      </main>
    </div>
  )
}
