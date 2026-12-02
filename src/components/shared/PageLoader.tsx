import { Loader2 } from 'lucide-react'

export function PageLoader({ label = 'Loading...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Loader2 className="h-5 w-5 animate-spin" />
      <span className="text-xs tracking-wide">{label}</span>
    </div>
  )
}
