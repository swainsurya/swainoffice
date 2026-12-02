import CharacterCount from '@tiptap/extension-character-count'
import Highlight from '@tiptap/extension-highlight'
import Image from '@tiptap/extension-image'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import { Table } from '@tiptap/extension-table'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import { TableRow } from '@tiptap/extension-table-row'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyleKit } from '@tiptap/extension-text-style'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { ChevronDown, ChevronUp, Download, Replace, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { PageLoader } from '@/components/shared/PageLoader'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EditorHeader } from '@/features/editors/components/EditorHeader'
import {
  buildWordCompatibleHtml,
  DEFAULT_DOC_PAGE_SETUP,
  findMatchesInDoc,
  PageBreak,
  ParagraphFormat,
  parseDocContent,
  SearchHighlightExtension,
  searchPluginKey,
  serializeDocContent,
  type DocPageSetup,
} from '@/features/editors/doc/docExtensions'
import { DocRibbon } from '@/features/editors/doc/DocRibbon'
import { loadFileWithContent, saveFileContent } from '@/features/files/fileService'
import { loadLocalStandaloneFile, saveLocalStandaloneFile } from '@/features/files/localFileService'
import { useManualSave } from '@/hooks/useManualSave'
import { useAuthStore } from '@/stores/authStore'
import { useEditorStore } from '@/stores/editorStore'

interface DocSavePayload {
  content: string
  title: string
}

interface OutlineHeading {
  pos: number
  level: number
  text: string
}

const PAGE_WIDTH_PX: Record<DocPageSetup['size'], { portrait: number; landscape: number }> = {
  letter: { portrait: 816, landscape: 1056 },
  a4: { portrait: 794, landscape: 1123 },
  legal: { portrait: 816, landscape: 1344 },
}

const MARGIN_PADDING: Record<DocPageSetup['margins'], string> = {
  normal: '56px 64px',
  narrow: '28px 32px',
  wide: '72px 96px',
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function DocEditorPage({ standalone = false }: { standalone?: boolean }) {
  const { id } = useParams<{ id: string }>()
  const user = useAuthStore((s) => s.user)
  const docTitle = useEditorStore((s) => s.title)
  const setActiveFile = useEditorStore((s) => s.setActiveFile)
  const resetEditor = useEditorStore((s) => s.resetEditor)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryNonce, setRetryNonce] = useState(0)
  const [wordCount, setWordCount] = useState(0)
  const [charCount, setCharCount] = useState(0)
  const [paragraphCount, setParagraphCount] = useState(0)
  const [headings, setHeadings] = useState<OutlineHeading[]>([])

  const [pageSetup, setPageSetup] = useState<DocPageSetup>(DEFAULT_DOC_PAGE_SETUP)
  const [zoom, setZoom] = useState(100)
  const [showRuler, setShowRuler] = useState(true)
  const [showOutline, setShowOutline] = useState(false)
  const [statsOpen, setStatsOpen] = useState(false)

  const [findOpen, setFindOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [replaceTerm, setReplaceTerm] = useState('')
  const [caseSensitive, setCaseSensitive] = useState(false)
  const [activeMatchIndex, setActiveMatchIndex] = useState(0)
  const [docRev, setDocRev] = useState(0)

  const titleRef = useRef('Untitled Document')
  const pageSetupRef = useRef<DocPageSetup>(DEFAULT_DOC_PAGE_SETUP)
  const isHydratingRef = useRef(true)
  const editorRef = useRef<ReturnType<typeof useEditor>>(null)

  useEffect(() => {
    pageSetupRef.current = pageSetup
  }, [pageSetup])

  const saveFn = useCallback(
    async (payload: DocSavePayload) => {
      if (standalone) {
        saveLocalStandaloneFile('doc', payload.content, payload.title)
        return
      }
      if (!id || !user) return
      await saveFileContent(id, user.uid, payload.content, payload.title)
    },
    [id, user, standalone],
  )

  const getSavePayload = useCallback((): DocSavePayload | null => {
    const currentEditor = editorRef.current
    if (!currentEditor || isHydratingRef.current) return null
    return {
      content: serializeDocContent(currentEditor.getJSON(), pageSetupRef.current),
      title: titleRef.current,
    }
  }, [])

  const { markDirty, saveNow } = useManualSave<DocSavePayload>(saveFn, getSavePayload)

  const refreshStatsAndOutline = useCallback((ed: NonNullable<ReturnType<typeof useEditor>>) => {
    setWordCount(ed.storage.characterCount.words())
    setCharCount(ed.storage.characterCount.characters())

    let pCount = 0
    const foundHeadings: OutlineHeading[] = []
    ed.state.doc.descendants((node, pos) => {
      if (node.type.name === 'paragraph' && node.textContent.trim().length > 0) {
        pCount += 1
      }
      if (node.type.name === 'heading') {
        foundHeadings.push({
          pos,
          level: Number(node.attrs.level) || 1,
          text: node.textContent.trim() || 'Untitled heading',
        })
      }
    })
    setParagraphCount(pCount)
    setHeadings(foundHeadings)
  }, [])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
        link: {
          openOnClick: false,
          HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
        },
      }),
      TextStyleKit.configure({
        lineHeight: false,
      }),
      Highlight.configure({ multicolor: true }),
      Subscript,
      Superscript,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Image,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      ParagraphFormat,
      PageBreak,
      SearchHighlightExtension,
      CharacterCount,
    ],
    content: '<p></p>',
    onUpdate: ({ editor: ed }) => {
      refreshStatsAndOutline(ed)
      setDocRev((r) => r + 1)
      if (isHydratingRef.current) return
      markDirty()
    },
  })

  useEffect(() => {
    editorRef.current = editor
  }, [editor])

  useEffect(() => {
    if (!editor || (!standalone && !id)) return
    let cancelled = false
    isHydratingRef.current = true
    setLoading(true)
    setError(null)

    const hydrate = ({ title, rawContent }: { title: string; rawContent: string | null }) => {
      if (cancelled) return
      titleRef.current = title
      setActiveFile(standalone ? 'standalone-doc' : id!, 'doc', title)

      const parsed = parseDocContent(rawContent)
      pageSetupRef.current = parsed.pageSetup
      setPageSetup(parsed.pageSetup)
      editor.commands.setContent(parsed.content)
      refreshStatsAndOutline(editor)
      isHydratingRef.current = false
      setLoading(false)
    }

    if (standalone) {
      hydrate(loadLocalStandaloneFile('doc'))
    } else {
      loadFileWithContent(id!)
        .then(({ file, rawContent }) => hydrate({ title: file.title, rawContent }))
        .catch((err) => {
          if (cancelled) return
          setError(err instanceof Error ? err.message : 'Failed to load document.')
          setLoading(false)
        })
    }

    return () => {
      cancelled = true
      resetEditor()
    }
  }, [id, standalone, editor, setActiveFile, resetEditor, refreshStatsAndOutline, retryNonce])

  const searchMatches = useMemo(() => {
    void docRev
    if (!editor || !findOpen || !searchTerm) return []
    return findMatchesInDoc(editor.state.doc, searchTerm, caseSensitive)
  }, [editor, findOpen, searchTerm, caseSensitive, docRev])

  const matchCount = searchMatches.length

  // Sync Find & Replace decorations
  useEffect(() => {
    if (!editor) return
    editor.view.dispatch(
      editor.state.tr.setMeta(searchPluginKey, {
        term: findOpen ? searchTerm : '',
        caseSensitive,
        activeIndex: activeMatchIndex,
      }),
    )
  }, [editor, findOpen, searchTerm, caseSensitive, activeMatchIndex])

  // Keyboard shortcut Ctrl+F / Ctrl+H for Find & Replace
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'h')) {
        e.preventDefault()
        setFindOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleTitleChange = (nextTitle: string) => {
    titleRef.current = nextTitle
    markDirty()
  }

  const handleUpdatePageSetup = (patch: Partial<DocPageSetup>) => {
    setPageSetup((prev) => {
      const next = { ...prev, ...patch }
      pageSetupRef.current = next
      return next
    })
    markDirty()
  }

  const jumpToMatch = (nextIdx: number) => {
    if (!editor || !searchTerm) return
    const matches = findMatchesInDoc(editor.state.doc, searchTerm, caseSensitive)
    if (matches.length === 0) return
    const wrapped = ((nextIdx % matches.length) + matches.length) % matches.length
    setActiveMatchIndex(wrapped)
    const target = matches[wrapped]
    editor.chain().focus().setTextSelection(target).scrollIntoView().run()
  }

  const handleReplaceOne = () => {
    if (!editor || !searchTerm) return
    const matches = findMatchesInDoc(editor.state.doc, searchTerm, caseSensitive)
    if (matches.length === 0) {
      toast.info('No matching text found.')
      return
    }
    const idx = ((activeMatchIndex % matches.length) + matches.length) % matches.length
    const target = matches[idx]
    editor.chain().focus().insertContentAt({ from: target.from, to: target.to }, replaceTerm).run()
    toast.success('Replaced 1 occurrence')
  }

  const handleReplaceAll = () => {
    if (!editor || !searchTerm) return
    const matches = findMatchesInDoc(editor.state.doc, searchTerm, caseSensitive)
    if (matches.length === 0) {
      toast.info('No matching text found.')
      return
    }
    const tr = editor.state.tr
    for (let i = matches.length - 1; i >= 0; i--) {
      tr.insertText(replaceTerm, matches[i].from, matches[i].to)
    }
    editor.view.dispatch(tr)
    setActiveMatchIndex(0)
    toast.success(`Replaced ${matches.length} occurrence(s)`)
  }

  const handleExportPdf = () => {
    window.print()
    toast.success('Opened print / PDF dialog')
  }

  const handleExportWordDoc = () => {
    if (!editor) return
    const html = buildWordCompatibleHtml(titleRef.current || 'Document', editor.getHTML(), pageSetup)
    downloadBlob(html, `${titleRef.current || 'document'}.doc`, 'application/msword;charset=utf-8')
    toast.success('Exported Word (.doc) file')
  }

  const handleExportHtml = () => {
    if (!editor) return
    const html = buildWordCompatibleHtml(titleRef.current || 'Document', editor.getHTML(), pageSetup)
    downloadBlob(html, `${titleRef.current || 'document'}.html`, 'text/html;charset=utf-8')
    toast.success('Exported HTML file')
  }

  const handleExportText = () => {
    if (!editor) return
    downloadBlob(editor.getText(), `${titleRef.current || 'document'}.txt`, 'text/plain;charset=utf-8')
    toast.success('Exported plain text (.txt)')
  }

  const handleImportDocument = async (file: File) => {
    if (!editor) return
    const text = await file.text()
    if (file.name.endsWith('.html') || file.name.endsWith('.htm')) {
      editor.commands.setContent(text)
    } else {
      const paragraphs = text
        .split(/\r?\n\r?\n/)
        .map((p) => `<p>${p.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, '<br/>')}</p>`)
        .join('')
      editor.commands.setContent(paragraphs || '<p></p>')
    }
    refreshStatsAndOutline(editor)
    markDirty()
    toast.success(`Imported "${file.name}"`)
  }

  const handleClearDocument = () => {
    if (!editor) return
    editor.commands.setContent('<p></p>')
    refreshStatsAndOutline(editor)
    markDirty()
    toast.success('Document cleared')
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

  const pageWidthPx = PAGE_WIDTH_PX[pageSetup.size][pageSetup.orientation]
  const noSpaceChars = editor ? editor.getText().replace(/\s+/g, '').length : 0
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200))

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <EditorHeader
        type="doc"
        standalone={standalone}
        onTitleChange={handleTitleChange}
        onSave={() => saveNow()}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            className="h-8 text-xs"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export PDF
          </Button>
        }
      />

      {editor && (
        <DocRibbon
          editor={editor}
          pageSetup={pageSetup}
          onUpdatePageSetup={handleUpdatePageSetup}
          zoom={zoom}
          onZoomChange={setZoom}
          showRuler={showRuler}
          onToggleRuler={() => setShowRuler((v) => !v)}
          showOutline={showOutline}
          onToggleOutline={() => setShowOutline((v) => !v)}
          findOpen={findOpen}
          onToggleFind={() => setFindOpen((v) => !v)}
          onOpenStats={() => setStatsOpen(true)}
          onExportPdf={handleExportPdf}
          onExportWordDoc={handleExportWordDoc}
          onExportHtml={handleExportHtml}
          onExportText={handleExportText}
          onImportDocument={(file) => void handleImportDocument(file)}
          onClearDocument={handleClearDocument}
        />
      )}

      {/* Find & Replace Bar */}
      {findOpen && (
        <div className="print:hidden border-b border-border bg-muted/30 px-4 py-2">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2">
            <input
              type="search"
              autoFocus
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
                setActiveMatchIndex(0)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') jumpToMatch(activeMatchIndex + (e.shiftKey ? -1 : 1))
                if (e.key === 'Escape') setFindOpen(false)
              }}
              placeholder="Find in document..."
              aria-label="Find text"
              className="h-7 w-48 rounded border border-input bg-background px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <span className="font-mono text-[11px] text-muted-foreground">
              {matchCount === 0 ? '0 matches' : `${(activeMatchIndex % matchCount) + 1} / ${matchCount}`}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Previous match"
              disabled={matchCount === 0}
              onClick={() => jumpToMatch(activeMatchIndex - 1)}
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Next match"
              disabled={matchCount === 0}
              onClick={() => jumpToMatch(activeMatchIndex + 1)}
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </Button>

            <input
              type="text"
              value={replaceTerm}
              onChange={(e) => setReplaceTerm(e.target.value)}
              placeholder="Replace with..."
              aria-label="Replace text"
              className="h-7 w-44 rounded border border-input bg-background px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <Button type="button" variant="outline" size="xs" onClick={handleReplaceOne}>
              <Replace className="mr-1 h-3 w-3" />
              Replace
            </Button>
            <Button type="button" variant="outline" size="xs" onClick={handleReplaceAll}>
              Replace all
            </Button>
            <label className="flex items-center gap-1 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => setCaseSensitive(e.target.checked)}
              />
              Match case
            </label>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="ml-auto"
              aria-label="Close find and replace"
              onClick={() => setFindOpen(false)}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {/* Document Outline Sidebar */}
        {showOutline && !loading && (
          <aside className="print:hidden hidden w-60 shrink-0 border-r border-border bg-background p-4 md:block">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              Document Outline
            </p>
            {headings.length === 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Add headings (H1–H4) to navigate sections here.
              </p>
            ) : (
              <ul className="mt-3 space-y-1">
                {headings.map((h) => (
                  <li key={`${h.pos}-${h.text}`}>
                    <button
                      type="button"
                      onClick={() =>
                        editor?.chain().focus().setTextSelection(h.pos + 1).scrollIntoView().run()
                      }
                      className="w-full truncate rounded px-2 py-1 text-left text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
                      style={{ paddingLeft: `${(h.level - 1) * 10 + 8}px` }}
                    >
                      {h.text}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}

        <main className="flex-1 overflow-auto bg-muted/20 px-4 py-6 print:bg-white print:p-0">
          {loading ? (
            <PageLoader label="Loading document..." />
          ) : (
            <div className="mx-auto flex flex-col items-center">
              {showRuler && (
                <div
                  className="print:hidden mb-2 hidden h-5 items-center justify-between rounded border border-border bg-card px-4 font-mono text-[9px] text-muted-foreground sm:flex"
                  style={{
                    width: `${pageWidthPx}px`,
                    maxWidth: '100%',
                    transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
                    transformOrigin: 'top center',
                  }}
                  aria-hidden="true"
                >
                  {Array.from({ length: 13 }).map((_, idx) => (
                    <span key={idx}>{idx}&Prime;</span>
                  ))}
                </div>
              )}

              <div
                className="w-full rounded-xl border border-border bg-card shadow-xs print:w-full print:border-0 print:bg-white print:p-0 print:shadow-none"
                style={{
                  maxWidth: `${pageWidthPx}px`,
                  padding: MARGIN_PADDING[pageSetup.margins],
                  backgroundColor: pageSetup.pageColor || undefined,
                  color: pageSetup.pageColor ? '#171717' : undefined,
                  transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
                  transformOrigin: 'top center',
                }}
              >
                {pageSetup.headerText && (
                  <div className="mb-6 border-b border-border/70 pb-2 text-xs text-muted-foreground">
                    {pageSetup.headerText}
                  </div>
                )}

                <EditorContent editor={editor} />

                {(pageSetup.footerText || pageSetup.showPageNumbers) && (
                  <div className="mt-8 flex items-center justify-between border-t border-border/70 pt-2 text-xs text-muted-foreground">
                    <span>{pageSetup.footerText}</span>
                    {pageSetup.showPageNumbers && <span className="font-mono">Page 1</span>}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      <footer className="print:hidden border-t border-border bg-background px-6 py-2">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
          <div className="flex items-center gap-4">
            <span>{wordCount} words</span>
            <span>{charCount} characters</span>
            <span className="hidden sm:inline">{paragraphCount} paragraphs</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="uppercase">
              {pageSetup.size} · {pageSetup.orientation}
            </span>
            <span>{zoom}%</span>
          </div>
        </div>
      </footer>

      <Dialog open={statsOpen} onOpenChange={setStatsOpen}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>Word Count &amp; Statistics</DialogTitle>
            <DialogDescription>Summary for &ldquo;{docTitle}&rdquo;</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between border-b border-border py-1">
              <span className="text-muted-foreground">Words</span>
              <span className="font-mono font-medium">{wordCount}</span>
            </div>
            <div className="flex justify-between border-b border-border py-1">
              <span className="text-muted-foreground">Characters (with spaces)</span>
              <span className="font-mono font-medium">{charCount}</span>
            </div>
            <div className="flex justify-between border-b border-border py-1">
              <span className="text-muted-foreground">Characters (no spaces)</span>
              <span className="font-mono font-medium">{noSpaceChars}</span>
            </div>
            <div className="flex justify-between border-b border-border py-1">
              <span className="text-muted-foreground">Paragraphs</span>
              <span className="font-mono font-medium">{paragraphCount}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Est. reading time</span>
              <span className="font-mono font-medium">~{readingMinutes} min</span>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => setStatsOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
