import { AlertCircle, ArrowLeft, Check, FileText, Loader2, Presentation, Save, Table2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { ThemeToggle } from '@/components/shared/ThemeToggle'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useEditorStore, type FileType } from '@/stores/editorStore'

interface EditorHeaderProps {
  type: FileType
  onTitleChange: (nextTitle: string) => void
  onSave: () => Promise<boolean> | boolean | void
  standalone?: boolean
  actions?: ReactNode
}

const icons: Record<FileType, typeof FileText> = {
  doc: FileText,
  sheet: Table2,
  slides: Presentation,
}

export function EditorHeader({
  type,
  onTitleChange,
  onSave,
  standalone = false,
  actions,
}: EditorHeaderProps) {
  const navigate = useNavigate()
  const title = useEditorStore((s) => s.title)
  const setTitle = useEditorStore((s) => s.setTitle)
  const saveStatus = useEditorStore((s) => s.saveStatus)
  const saveError = useEditorStore((s) => s.saveError)
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false)

  const Icon = icons[type]
  const hasUnsavedOrError = saveStatus === 'unsaved' || saveStatus === 'error'

  const handleBackClick = () => {
    if (hasUnsavedOrError) {
      setLeaveDialogOpen(true)
      return
    }
    navigate('/dashboard')
  }

  const handleSaveAndLeave = async () => {
    const saved = await onSave()
    if (saved !== false) {
      setLeaveDialogOpen(false)
      navigate('/dashboard')
    }
  }

  return (
    <>
      <header className="print:hidden sticky top-0 z-30 flex h-13 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2.5">
          {!standalone && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              title="Back to dashboard"
              aria-label="Back to dashboard"
              onClick={handleBackClick}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}

          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              onTitleChange(e.target.value)
            }}
            aria-label="Document title"
            className="h-8 min-w-0 max-w-xs truncate rounded-md border border-transparent bg-transparent px-2 text-sm font-medium text-foreground hover:border-border focus:border-ring focus:bg-background focus:outline-none"
          />

          <span
            role="status"
            aria-live="polite"
            className="hidden items-center gap-1.5 font-mono text-[11px] text-muted-foreground sm:inline-flex"
            title={saveError ?? undefined}
          >
            {saveStatus === 'unsaved' && (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                Unsaved
              </>
            )}
            {saveStatus === 'saving' && (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                Saving
              </>
            )}
            {saveStatus === 'saved' && (
              <>
                <Check className="h-3 w-3 text-foreground" />
                Saved
              </>
            )}
            {saveStatus === 'error' && (
              <span className="inline-flex max-w-[260px] items-center gap-1 truncate text-destructive">
                <AlertCircle className="h-3 w-3 shrink-0" />
                <span className="truncate">{saveError || 'Error saving'}</span>
              </span>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={hasUnsavedOrError ? 'default' : 'outline'}
            size="sm"
            disabled={saveStatus === 'saving'}
            onClick={() => void onSave()}
            title="Save changes (Ctrl+S)"
            className="h-8 text-xs"
          >
            {saveStatus === 'saving' ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="mr-1.5 h-3.5 w-3.5" />
            )}
            {saveStatus === 'saving' ? 'Saving...' : 'Save'}
          </Button>
          {actions}
          <ThemeToggle />
        </div>
      </header>

      <AlertDialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unsaved changes</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes in &ldquo;{title || 'Untitled'}&rdquo;. Save before returning
              to the dashboard, or discard your changes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setLeaveDialogOpen(false)
                navigate('/dashboard')
              }}
            >
              Discard &amp; Leave
            </AlertDialogAction>
            <AlertDialogAction onClick={() => void handleSaveAndLeave()}>
              Save &amp; Leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
