import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'

export default function SlidesEditorPlaceholder() {
  const { id } = useParams()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <p className="font-mono text-xs text-muted-foreground">/slides/{id}</p>
      <h1 className="text-xl font-semibold tracking-tight">Slides Editor (Phase 7)</h1>
      <Button asChild variant="outline" size="sm">
        <Link to="/">Back home</Link>
      </Button>
    </div>
  )
}
