import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { sendResetEmail } from '@/features/auth/authService'
import { AuthLayout } from '@/features/auth/components/AuthLayout'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await sendResetEmail(email)
      setSent(true)
      toast.success('Password reset link sent')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to send reset email.'
      setError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Reset password"
      subtitle="Enter your email and we will send you a reset link"
      footer={
        <Link to="/login" className="font-medium text-foreground underline underline-offset-4">
          Back to log in
        </Link>
      }
    >
      {sent ? (
        <div role="status" className="space-y-4 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted">
            <CheckCircle2 className="h-5 w-5 text-foreground" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">Reset link sent</p>
            <p className="text-xs text-muted-foreground">
              If an account exists for <strong>{email}</strong>, check your inbox for instructions.
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="w-full">
            <Link to="/login">Return to log in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-xs font-medium text-foreground">
              Email
            </label>
            <input
              id="reset-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <Button type="submit" disabled={submitting} className="h-9 w-full text-sm font-medium">
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
