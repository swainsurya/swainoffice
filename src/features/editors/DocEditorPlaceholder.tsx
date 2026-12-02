import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'

export default function DocEditorPlaceholder() {
  const { id } = useParams()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <p className="font-mono text-xs text-muted-foreground">/doc/{id}</p>
      <h1 className="text-xl font-semibold tracking-tight">Docs Editor (Phase 5)</h1>
      <Button asChild variant="outline" size="sm">
        <Link to="/">Back home</Link>
      </Button>
    </div>
  )
}
