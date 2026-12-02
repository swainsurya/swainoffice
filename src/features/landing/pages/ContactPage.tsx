import { CheckCircle2, Mail, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { InfoPageLayout } from '@/features/landing/components/InfoPageLayout'

export function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error('Please fill in all fields.')
      return
    }
    setSubmitted(true)
    toast.success('Thanks for reaching out! Your message has been received.')
  }

  return (
    <InfoPageLayout
      eyebrow="Contact"
      title="Get in touch"
      subtitle="Have feedback, a feature idea, or need help with your swainOffice workspace? Send us a note."
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <Mail className="h-5 w-5 text-foreground" />
          <h2 className="mt-3 text-sm font-semibold text-foreground">Support &amp; Feedback</h2>
          <p className="mt-1 text-xs">
            We welcome bug reports, feature requests, and partnership inquiries from teams and
            educators.
          </p>
          <p className="mt-3 font-mono text-xs text-foreground">support@swainoffice.app</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold text-foreground">Response Hours</h2>
          <p className="mt-1 text-xs">Monday – Saturday · 9:30 AM – 6:30 PM IST</p>
          <p className="mt-3 text-xs">
            Most inquiries are answered within one business day.
          </p>
        </div>
      </div>

      {submitted ? (
        <div
          role="status"
          className="flex flex-col items-center rounded-xl border border-border bg-card p-8 text-center"
        >
          <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          <h2 className="mt-3 text-base font-semibold text-foreground">Message sent</h2>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Thank you, {name}. We received your message and will reply to {email} soon.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-5"
            onClick={() => {
              setName('')
              setEmail('')
              setMessage('')
              setSubmitted(false)
            }}
          >
            Send another message
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-border bg-card p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="contact-name" className="block text-xs font-medium text-foreground">
                Your name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="contact-email" className="block text-xs font-medium text-foreground">
                Email address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="contact-message" className="block text-xs font-medium text-foreground">
              Message
            </label>
            <textarea
              id="contact-message"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us how we can help..."
              className="w-full rounded-md border border-input bg-background p-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <Button type="submit" size="sm" className="h-9 px-5">
            <Send className="mr-1.5 h-3.5 w-3.5" />
            Send message
          </Button>
        </form>
      )}
    </InfoPageLayout>
  )
}
