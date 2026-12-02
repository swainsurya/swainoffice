import { UniverSheetsCorePreset } from '@univerjs/preset-sheets-core'
import UniverPresetSheetsCoreEnUS from '@univerjs/preset-sheets-core/locales/en-US'
import '@univerjs/preset-sheets-core/lib/index.css'
import { createUniver, LocaleType, mergeLocales } from '@univerjs/presets'
import { Download, Upload } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { PageLoader } from '@/components/shared/PageLoader'
import { Button } from '@/components/ui/button'
import { EditorHeader } from '@/features/editors/components/EditorHeader'
import { parseCsv, serializeCsv } from '@/features/editors/sheet/csvUtils'
import { loadFileWithContent, saveFileContent } from '@/features/files/fileService'
import { loadLocalStandaloneFile, saveLocalStandaloneFile } from '@/features/files/localFileService'
import { useManualSave } from '@/hooks/useManualSave'
import { useAuthStore } from '@/stores/authStore'
import { useEditorStore } from '@/stores/editorStore'
import { useUiStore } from '@/stores/uiStore'

interface SheetSavePayload {
  content: string
  title: string
}

export default function SheetEditorPage({ standalone = false }: { standalone?: boolean }) {
  const { id } = useParams<{ id: string }>()
  const user = useAuthStore((s) => s.user)
  const resolvedTheme = useUiStore((s) => s.resolvedTheme)
  const setActiveFile = useEditorStore((s) => s.setActiveFile)
  const resetEditor = useEditorStore((s) => s.resetEditor)

  const containerRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const univerApiRef = useRef<ReturnType<typeof createUniver>['univerAPI'] | null>(null)
  const titleRef = useRef('Untitled Spreadsheet')
  const isHydratingRef = useRef(true)
  const isLoadedRef = useRef(false)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryNonce, setRetryNonce] = useState(0)
  const [initialSnapshot, setInitialSnapshot] = useState<Record<string, unknown> | null>(null)

  const saveFn = useCallback(
    async (payload: SheetSavePayload) => {
      if (standalone) {
        saveLocalStandaloneFile('sheet', payload.content, payload.title)
        return
      }
      if (!id || !user) return
      await saveFileContent(id, user.uid, payload.content, payload.title)
    },
    [id, user, standalone],
  )

  const getSavePayload = useCallback((): SheetSavePayload | null => {
    if (!isLoadedRef.current) return null
    const wb = univerApiRef.current?.getActiveWorkbook()
    if (!wb) return null
    return {
      content: JSON.stringify(wb.save()),
      title: titleRef.current,
    }
  }, [])

  const { markDirty, saveNow } = useManualSave<SheetSavePayload>(saveFn, getSavePayload)

  // Step 1: Load file metadata & content from Firestore or local standalone storage
  useEffect(() => {
    if (!standalone && !id) return
    let cancelled = false
    isLoadedRef.current = false
    setLoading(true)
    setError(null)

    const hydrate = ({ title, rawContent }: { title: string; rawContent: string | null }) => {
      if (cancelled) return
      titleRef.current = title
      setActiveFile(standalone ? 'standalone-sheet' : id!, 'sheet', title)

      if (rawContent) {
        try {
          setInitialSnapshot(JSON.parse(rawContent) as Record<string, unknown>)
        } catch {
          setInitialSnapshot({})
        }
      } else {
        setInitialSnapshot({})
      }
      isLoadedRef.current = true
      setLoading(false)
    }

    if (standalone) {
      hydrate(loadLocalStandaloneFile('sheet'))
    } else {
      loadFileWithContent(id!)
        .then(({ file, rawContent }) => hydrate({ title: file.title, rawContent }))
        .catch((err) => {
          if (cancelled) return
          setError(err instanceof Error ? err.message : 'Failed to load spreadsheet.')
          setLoading(false)
        })
    }

    return () => {
      cancelled = true
      resetEditor()
    }
  }, [id, standalone, setActiveFile, resetEditor, retryNonce])

  // Step 2: Mount Univer once snapshot is loaded
  useEffect(() => {
    if (loading || error || initialSnapshot === null) return
    const host = containerRef.current
    if (!host) return

    isHydratingRef.current = true
    const container = document.createElement('div')
    container.style.height = '100%'
    container.style.width = '100%'
    host.append(container)

    const { univer, univerAPI } = createUniver({
      locale: LocaleType.EN_US,
      locales: {
        [LocaleType.EN_US]: mergeLocales(UniverPresetSheetsCoreEnUS),
      },
      presets: [
        UniverSheetsCorePreset({
          container,
        }),
      ],
    })

    univerApiRef.current = univerAPI
    univerAPI.createWorkbook(initialSnapshot)

    if (typeof univerAPI.toggleDarkMode === 'function') {
      univerAPI.toggleDarkMode(resolvedTheme === 'dark')
    }

    // Allow initial render commands to settle before tracking edits
    const hydrateTimer = setTimeout(() => {
      isHydratingRef.current = false
    }, 300)

    const disposable = univerAPI.addEvent(univerAPI.Event.CommandExecuted, (event) => {
      if (isHydratingRef.current) return
      // Only mark dirty on mutation/operation commands, skip pure selection/scroll events
      if (event.params && typeof event.id === 'string' && event.id.includes('selection')) return
      markDirty()
    })

    return () => {
      clearTimeout(hydrateTimer)
      disposable?.dispose?.()
      univerApiRef.current = null
      queueMicrotask(() => {
        univer.dispose()
        container.remove()
      })
    }
  }, [loading, error, initialSnapshot, markDirty])

  // Sync theme changes to Univer
  useEffect(() => {
    const api = univerApiRef.current
    if (api && typeof api.toggleDarkMode === 'function') {
      api.toggleDarkMode(resolvedTheme === 'dark')
    }
  }, [resolvedTheme])

  const handleTitleChange = (nextTitle: string) => {
    titleRef.current = nextTitle
    markDirty()
  }

  const handleCsvExport = () => {
    const wb = univerApiRef.current?.getActiveWorkbook()
    const sheet = wb?.getActiveSheet()
    if (!sheet) return

    const maxRows = Math.min(sheet.getMaxRows(), 200)
    const maxCols = Math.min(sheet.getMaxColumns(), 50)
    const range = sheet.getRange(0, 0, maxRows, maxCols)
    const values = range.getValues() as (string | number | boolean | null | undefined)[][]

    // Trim trailing empty rows
    let lastNonEmptyRow = -1
    for (let r = values.length - 1; r >= 0; r--) {
      if (values[r].some((v) => v !== null && v !== undefined && v !== '')) {
        lastNonEmptyRow = r
        break
      }
    }
    const trimmed = lastNonEmptyRow >= 0 ? values.slice(0, lastNonEmptyRow + 1) : []
    const csv = serializeCsv(trimmed)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${titleRef.current || 'spreadsheet'}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Exported CSV')
  }

  const handleCsvImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const text = await file.text()
    const rows = parseCsv(text)
    if (rows.length === 0) {
      toast.error('No rows found in CSV file.')
      return
    }

    const wb = univerApiRef.current?.getActiveWorkbook()
    const sheet = wb?.getActiveSheet()
    if (!sheet) return

    const maxCols = Math.max(...rows.map((r) => r.length), 1)
    const normalized = rows.map((r) => {
      const padded = [...r]
      while (padded.length < maxCols) padded.push('')
      return padded
    })

    sheet.getRange(0, 0, normalized.length, maxCols).setValues(normalized)
    markDirty()
    toast.success(`Imported ${rows.length} rows from CSV`)
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <p className="max-w-md text-sm text-destructive">{error}</p>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" onClick={() => setRetryNonce((n) => n + 1)}>
            Retry
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <EditorHeader
        type="sheet"
        standalone={standalone}
        onTitleChange={handleTitleChange}
        onSave={() => saveNow()}
        actions={
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvImport}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 text-xs"
            >
              <Upload className="mr-1.5 h-3.5 w-3.5" />
              Import CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCsvExport}
              className="h-8 text-xs"
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        }
      />

      {loading ? (
        <PageLoader label="Loading spreadsheet..." />
      ) : (
        <div ref={containerRef} className="min-h-0 flex-1 w-full" />
      )}
    </div>
  )
}
