import type Konva from 'konva'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  ChevronLeft,
  ChevronRight,
  Copy,
  Expand,
  Grid2x2,
  Italic,
  Maximize2,
  Plus,
  StickyNote,
  Trash2,
  Underline as UnderlineIcon,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { PageLoader } from '@/components/shared/PageLoader'
import { Button } from '@/components/ui/button'
import { EditorHeader } from '@/features/editors/components/EditorHeader'
import { SlideCanvasStage } from '@/features/editors/slides/SlideCanvasStage'
import { SlidesRibbon } from '@/features/editors/slides/SlidesRibbon'
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  createDefaultPresentation,
  createElementForType,
  createSlideFromLayout,
  nextSlideUid,
  SLIDE_THEMES,
  type ElementAnimation,
  type PresentationData,
  type Slide,
  type SlideElement,
  type SlideElementType,
  type SlideLayoutId,
  type SlideThemeId,
} from '@/features/editors/slides/slidesTypes'
import { loadFileWithContent, saveFileContent } from '@/features/files/fileService'
import { loadLocalStandaloneFile, saveLocalStandaloneFile } from '@/features/files/localFileService'
import { useManualSave } from '@/hooks/useManualSave'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { useEditorStore } from '@/stores/editorStore'

interface SlidesSavePayload {
  content: string
  title: string
}

const CANVAS_SCALE = 0.78
const THUMB_SCALE = 0.165
const MAX_HISTORY = 40

const FONT_FAMILIES = [
  'Geist Variable, sans-serif',
  'Arial, sans-serif',
  'Georgia, serif',
  '"Times New Roman", serif',
  'Verdana, sans-serif',
  '"Courier New", monospace',
]

export default function SlidesEditorPage({ standalone = false }: { standalone?: boolean }) {
  const { id } = useParams<{ id: string }>()
  const user = useAuthStore((s) => s.user)
  const setActiveFile = useEditorStore((s) => s.setActiveFile)
  const resetEditor = useEditorStore((s) => s.resetEditor)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryNonce, setRetryNonce] = useState(0)
  const [deck, setDeck] = useState<PresentationData>(createDefaultPresentation)
  const [past, setPast] = useState<PresentationData[]>([])
  const [future, setFuture] = useState<PresentationData[]>([])
  const [activeSlideIdx, setActiveSlideIdx] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingTextId, setEditingTextId] = useState<string | null>(null)
  const [clipboardEl, setClipboardEl] = useState<SlideElement | null>(null)

  const [showGrid, setShowGrid] = useState(false)
  const [showNotes, setShowNotes] = useState(true)
  const [presentMode, setPresentMode] = useState(false)
  const [presentNotesOpen, setPresentNotesOpen] = useState(false)
  const [deleteSlideIdx, setDeleteSlideIdx] = useState<number | null>(null)
  const [pendingLayout, setPendingLayout] = useState<SlideLayoutId | null>(null)

  const titleRef = useRef('Untitled Presentation')
  const deckRef = useRef<PresentationData>(deck)
  const isLoadedRef = useRef(false)
  const transformerRef = useRef<Konva.Transformer>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const presentContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    deckRef.current = deck
  }, [deck])

  const saveFn = useCallback(
    async (payload: SlidesSavePayload) => {
      if (standalone) {
        saveLocalStandaloneFile('slides', payload.content, payload.title)
        return
      }
      if (!id || !user) return
      await saveFileContent(id, user.uid, payload.content, payload.title)
    },
    [id, user, standalone],
  )

  const getSavePayload = useCallback((): SlidesSavePayload | null => {
    if (!isLoadedRef.current) return null
    return {
      content: JSON.stringify(deckRef.current),
      title: titleRef.current,
    }
  }, [])

  const { markDirty, saveNow } = useManualSave<SlidesSavePayload>(saveFn, getSavePayload)

  useEffect(() => {
    if (!standalone && !id) return
    let cancelled = false
    isLoadedRef.current = false
    setLoading(true)
    setError(null)

    const hydrate = ({ title, rawContent }: { title: string; rawContent: string | null }) => {
      if (cancelled) return
      titleRef.current = title
      setActiveFile(standalone ? 'standalone-slides' : id!, 'slides', title)
      if (rawContent) {
        try {
          const parsed = JSON.parse(rawContent) as PresentationData
          if (parsed.slides && parsed.slides.length > 0) {
            deckRef.current = parsed
            setDeck(parsed)
          }
        } catch {
          const fallback = createDefaultPresentation()
          deckRef.current = fallback
          setDeck(fallback)
        }
      }
      setPast([])
      setFuture([])
      isLoadedRef.current = true
      setLoading(false)
    }

    if (standalone) {
      hydrate(loadLocalStandaloneFile('slides'))
    } else {
      loadFileWithContent(id!)
        .then(({ file, rawContent }) => hydrate({ title: file.title, rawContent }))
        .catch((err) => {
          if (cancelled) return
          setError(err instanceof Error ? err.message : 'Failed to load presentation.')
          setLoading(false)
        })
    }

    return () => {
      cancelled = true
      resetEditor()
    }
  }, [id, standalone, setActiveFile, resetEditor, retryNonce])

  const updateDeck = useCallback(
    (updater: (prev: PresentationData) => PresentationData, recordHistory: boolean = true) => {
      setDeck((prev) => {
        const next = updater(prev)
        if (recordHistory) {
          setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev])
          setFuture([])
        }
        return next
      })
      markDirty()
    },
    [markDirty],
  )

  const handleUndo = useCallback(() => {
    if (past.length === 0) return
    const previous = past[past.length - 1]
    setPast((p) => p.slice(0, -1))
    setFuture((f) => [deckRef.current, ...f])
    setDeck(previous)
    setActiveSlideIdx((idx) => Math.min(idx, Math.max(0, previous.slides.length - 1)))
    setSelectedId(null)
    setEditingTextId(null)
    markDirty()
  }, [past, markDirty])

  const handleRedo = useCallback(() => {
    if (future.length === 0) return
    const next = future[0]
    setFuture((f) => f.slice(1))
    setPast((p) => [...p, deckRef.current])
    setDeck(next)
    setActiveSlideIdx((idx) => Math.min(idx, Math.max(0, next.slides.length - 1)))
    setSelectedId(null)
    setEditingTextId(null)
    markDirty()
  }, [future, markDirty])

  const activeSlide: Slide = deck.slides[activeSlideIdx] ?? deck.slides[0]
  const theme = SLIDE_THEMES[deck.theme] ?? SLIDE_THEMES['minimal-light']
  const selectedElement = activeSlide?.elements.find((el) => el.id === selectedId) ?? null
  const editingElement = activeSlide?.elements.find((el) => el.id === editingTextId) ?? null

  // Attach Konva Transformer to selected node
  useEffect(() => {
    if (presentMode) return
    const tr = transformerRef.current
    const stage = stageRef.current
    if (!tr || !stage) return
    if (!selectedId || editingTextId === selectedId) {
      tr.nodes([])
      tr.getLayer()?.batchDraw()
      return
    }
    const node = stage.findOne(`#${selectedId}`)
    tr.nodes(node ? [node] : [])
    tr.getLayer()?.batchDraw()
  }, [selectedId, editingTextId, activeSlideIdx, deck, presentMode])

  const updateElement = useCallback(
    (elId: string, attrs: Partial<SlideElement>, recordHistory: boolean = true) => {
      updateDeck(
        (prev) => ({
          ...prev,
          slides: prev.slides.map((s, i) =>
            i === activeSlideIdx
              ? {
                  ...s,
                  elements: s.elements.map((el) => (el.id === elId ? { ...el, ...attrs } : el)),
                }
              : s,
          ),
        }),
        recordHistory,
      )
    },
    [activeSlideIdx, updateDeck],
  )

  const deleteSelectedElement = useCallback(() => {
    if (!selectedId) return
    updateDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((s, i) =>
        i === activeSlideIdx
          ? { ...s, elements: s.elements.filter((el) => el.id !== selectedId) }
          : s,
      ),
    }))
    setSelectedId(null)
    setEditingTextId(null)
  }, [selectedId, activeSlideIdx, updateDeck])

  const duplicateSelectedElement = useCallback(() => {
    if (!selectedElement) return
    const clone: SlideElement = {
      ...JSON.parse(JSON.stringify(selectedElement)),
      id: nextSlideUid('el'),
      x: Math.min(CANVAS_WIDTH - 40, selectedElement.x + 24),
      y: Math.min(CANVAS_HEIGHT - 40, selectedElement.y + 24),
    }
    updateDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((s, i) =>
        i === activeSlideIdx ? { ...s, elements: [...s.elements, clone] } : s,
      ),
    }))
    setSelectedId(clone.id)
  }, [selectedElement, activeSlideIdx, updateDeck])

  const pasteElement = useCallback(() => {
    if (!clipboardEl) return
    const pasted: SlideElement = {
      ...JSON.parse(JSON.stringify(clipboardEl)),
      id: nextSlideUid('el'),
      x: Math.min(CANVAS_WIDTH - 40, clipboardEl.x + 24),
      y: Math.min(CANVAS_HEIGHT - 40, clipboardEl.y + 24),
    }
    updateDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((s, i) =>
        i === activeSlideIdx ? { ...s, elements: [...s.elements, pasted] } : s,
      ),
    }))
    setSelectedId(pasted.id)
  }, [clipboardEl, activeSlideIdx, updateDeck])

  // Keyboard shortcuts for editor & Present Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (presentMode) {
        if (e.key === 'Escape') {
          setPresentMode(false)
        } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
          e.preventDefault()
          setActiveSlideIdx((i) => Math.min(deck.slides.length - 1, i + 1))
        } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault()
          setActiveSlideIdx((i) => Math.max(0, i - 1))
        }
        return
      }

      if (e.key === 'F5') {
        e.preventDefault()
        setActiveSlideIdx(0)
        setSelectedId(null)
        setEditingTextId(null)
        setPresentMode(true)
        return
      }

      const target = e.target as HTMLElement | null
      const isTextField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      if (isTextField) return

      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        handleUndo()
      } else if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault()
        handleRedo()
      } else if (mod && e.key.toLowerCase() === 'c' && selectedElement) {
        e.preventDefault()
        setClipboardEl(JSON.parse(JSON.stringify(selectedElement)) as SlideElement)
        toast.success('Copied element')
      } else if (mod && e.key.toLowerCase() === 'v' && clipboardEl) {
        e.preventDefault()
        pasteElement()
      } else if (mod && e.key.toLowerCase() === 'd' && selectedElement) {
        e.preventDefault()
        duplicateSelectedElement()
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault()
        deleteSelectedElement()
      } else if (
        selectedElement &&
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
      ) {
        e.preventDefault()
        const step = e.shiftKey ? 10 : 2
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        updateElement(selectedElement.id, {
          x: selectedElement.x + dx,
          y: selectedElement.y + dy,
        })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    presentMode,
    deck.slides.length,
    selectedId,
    selectedElement,
    clipboardEl,
    handleUndo,
    handleRedo,
    pasteElement,
    duplicateSelectedElement,
    deleteSelectedElement,
    updateElement,
  ])

  const handleTitleChange = (nextTitle: string) => {
    titleRef.current = nextTitle
    markDirty()
  }

  const addSlide = (layout: SlideLayoutId = 'title-content') => {
    const newSlide = createSlideFromLayout(layout, theme)
    updateDeck((prev) => ({
      ...prev,
      slides: [...prev.slides, newSlide],
    }))
    setActiveSlideIdx(deck.slides.length)
    setSelectedId(null)
    setEditingTextId(null)
  }

  const duplicateSlide = () => {
    const copy: Slide = {
      ...JSON.parse(JSON.stringify(activeSlide)),
      id: nextSlideUid('slide'),
      elements: activeSlide.elements.map((el) => ({ ...el, id: nextSlideUid('el') })),
    }
    const insertAt = activeSlideIdx + 1
    updateDeck((prev) => {
      const slides = [...prev.slides]
      slides.splice(insertAt, 0, copy)
      return { ...prev, slides }
    })
    setActiveSlideIdx(insertAt)
    setSelectedId(null)
    toast.success('Slide duplicated')
  }

  const applyLayoutToActiveSlide = (layout: SlideLayoutId) => {
    const template = createSlideFromLayout(layout, theme)
    updateDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((s, i) =>
        i === activeSlideIdx
          ? {
              ...s,
              layout,
              elements: template.elements,
            }
          : s,
      ),
    }))
    setSelectedId(null)
    setEditingTextId(null)
    toast.success('Layout applied')
  }

  const confirmDeleteSlide = (idx: number) => {
    if (deck.slides.length <= 1) {
      toast.error('A presentation must have at least one slide.')
      return
    }
    updateDeck((prev) => ({
      ...prev,
      slides: prev.slides.filter((_, i) => i !== idx),
    }))
    setActiveSlideIdx((prev) => Math.max(0, Math.min(prev, deck.slides.length - 2)))
    setSelectedId(null)
    setEditingTextId(null)
    setDeleteSlideIdx(null)
    toast.success('Slide deleted')
  }

  const moveSlide = (idx: number, direction: -1 | 1) => {
    const target = idx + direction
    if (target < 0 || target >= deck.slides.length) return
    updateDeck((prev) => {
      const nextSlides = [...prev.slides]
      const [moved] = nextSlides.splice(idx, 1)
      nextSlides.splice(target, 0, moved)
      return { ...prev, slides: nextSlides }
    })
    setActiveSlideIdx(target)
  }

  const addElement = (
    type: SlideElementType,
    options?: { src?: string; rows?: number; cols?: number },
  ) => {
    const el = createElementForType(type, theme, options)
    updateDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((s, i) =>
        i === activeSlideIdx ? { ...s, elements: [...s.elements, el] } : s,
      ),
    }))
    setSelectedId(el.id)
  }

  const reorderElement = (mode: 'front' | 'forward' | 'backward' | 'back') => {
    if (!selectedId) return
    updateDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((s, i) => {
        if (i !== activeSlideIdx) return s
        const idx = s.elements.findIndex((el) => el.id === selectedId)
        if (idx < 0) return s
        const nextEls = [...s.elements]
        const [item] = nextEls.splice(idx, 1)
        if (mode === 'front') nextEls.push(item)
        else if (mode === 'back') nextEls.unshift(item)
        else if (mode === 'forward') nextEls.splice(Math.min(nextEls.length, idx + 1), 0, item)
        else nextEls.splice(Math.max(0, idx - 1), 0, item)
        return { ...s, elements: nextEls }
      }),
    }))
  }

  const alignElement = (align: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    if (!selectedElement) return
    const isCircle = selectedElement.type === 'circle'
    const halfW = selectedElement.width / 2
    const halfH = selectedElement.height / 2
    const patch: Partial<SlideElement> = {}
    switch (align) {
      case 'left':
        patch.x = isCircle ? halfW + 24 : 24
        break
      case 'center':
        patch.x = isCircle ? CANVAS_WIDTH / 2 : (CANVAS_WIDTH - selectedElement.width) / 2
        break
      case 'right':
        patch.x = isCircle ? CANVAS_WIDTH - halfW - 24 : CANVAS_WIDTH - selectedElement.width - 24
        break
      case 'top':
        patch.y = isCircle ? halfH + 24 : 24
        break
      case 'middle':
        patch.y = isCircle ? CANVAS_HEIGHT / 2 : (CANVAS_HEIGHT - selectedElement.height) / 2
        break
      case 'bottom':
        patch.y = isCircle ? CANVAS_HEIGHT - halfH - 24 : CANVAS_HEIGHT - selectedElement.height - 24
        break
    }
    updateElement(selectedElement.id, patch)
  }

  const changeTheme = (themeId: SlideThemeId) => {
    const nextTheme = SLIDE_THEMES[themeId]
    updateDeck((prev) => ({
      ...prev,
      theme: themeId,
      slides: prev.slides.map((s) => ({
        ...s,
        elements: s.elements.map((el) =>
          el.type === 'text' ? { ...el, fill: nextTheme.foreground } : el,
        ),
      })),
    }))
    toast.success(`Theme changed to ${nextTheme.name}`)
  }

  const handleExportPng = () => {
    const stage = stageRef.current
    if (!stage) return
    setSelectedId(null)
    requestAnimationFrame(() => {
      try {
        const dataUrl = stage.toDataURL({ pixelRatio: 2 })
        const a = document.createElement('a')
        a.href = dataUrl
        a.download = `${titleRef.current || 'slide'}-${activeSlideIdx + 1}.png`
        a.click()
        toast.success(`Exported slide ${activeSlideIdx + 1} as PNG`)
      } catch {
        toast.error('Could not export PNG (external cross-origin images may block canvas export).')
      }
    })
  }

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(deck, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${titleRef.current || 'presentation'}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Exported presentation JSON')
  }

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as PresentationData
      if (!parsed.slides || !Array.isArray(parsed.slides) || parsed.slides.length === 0) {
        toast.error('Invalid presentation JSON file.')
        return
      }
      updateDeck(() => parsed)
      setActiveSlideIdx(0)
      setSelectedId(null)
      toast.success(`Imported "${file.name}"`)
    } catch {
      toast.error('Could not parse JSON file.')
    }
  }

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await presentContainerRef.current?.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      // Fullscreen may be blocked in non-interactive contexts
    }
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

  const transition = activeSlide.transition ?? 'none'
  const slideMotionVariants = {
    none: { initial: { opacity: 1 }, animate: { opacity: 1 }, exit: { opacity: 1 } },
    fade: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } },
    slide: { initial: { opacity: 0, x: 48 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -48 } },
    zoom: { initial: { opacity: 0, scale: 0.94 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 1.04 } },
  }[transition]

  return (
    <div className="flex h-screen flex-col bg-background text-foreground print:h-auto">
      <EditorHeader
        type="slides"
        standalone={standalone}
        onTitleChange={handleTitleChange}
        onSave={() => saveNow()}
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setSelectedId(null)
              setEditingTextId(null)
              setPresentMode(true)
            }}
            className="h-8 text-xs"
          >
            <Maximize2 className="mr-1.5 h-3.5 w-3.5" />
            Present
          </Button>
        }
      />

      <SlidesRibbon
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        hasSelection={selectedElement !== null}
        hasClipboard={clipboardEl !== null}
        selectedElement={selectedElement}
        currentTheme={deck.theme}
        slideBackground={activeSlide.background}
        slideTransition={activeSlide.transition ?? 'none'}
        showGrid={showGrid}
        showNotes={showNotes}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onAddSlide={addSlide}
        onDuplicateSlide={duplicateSlide}
        onApplyLayout={(layout) => {
          if (activeSlide.elements.length > 0) {
            setPendingLayout(layout)
          } else {
            applyLayoutToActiveSlide(layout)
          }
        }}
        onAddElement={addElement}
        onCopyElement={() => {
          if (!selectedElement) return
          setClipboardEl(JSON.parse(JSON.stringify(selectedElement)) as SlideElement)
          toast.success('Copied element')
        }}
        onPasteElement={pasteElement}
        onDuplicateElement={duplicateSelectedElement}
        onDeleteElement={deleteSelectedElement}
        onReorderElement={reorderElement}
        onAlignElement={alignElement}
        onChangeTheme={changeTheme}
        onChangeSlideBackground={(color) => {
          updateDeck((prev) => ({
            ...prev,
            slides: prev.slides.map((s, i) =>
              i === activeSlideIdx ? { ...s, background: color } : s,
            ),
          }))
        }}
        onApplyBackgroundToAll={() => {
          updateDeck((prev) => ({
            ...prev,
            slides: prev.slides.map((s) => ({ ...s, background: activeSlide.background })),
          }))
          toast.success('Applied background to all slides')
        }}
        onChangeTransition={(nextTransition) => {
          updateDeck((prev) => ({
            ...prev,
            slides: prev.slides.map((s, i) =>
              i === activeSlideIdx ? { ...s, transition: nextTransition } : s,
            ),
          }))
        }}
        onApplyTransitionToAll={() => {
          const currentTrans = activeSlide.transition ?? 'none'
          updateDeck((prev) => ({
            ...prev,
            slides: prev.slides.map((s) => ({ ...s, transition: currentTrans })),
          }))
          toast.success('Applied transition to all slides')
        }}
        onChangeElementAnimation={(anim: ElementAnimation) => {
          if (!selectedElement) return
          updateElement(selectedElement.id, { animation: anim })
        }}
        onToggleGrid={() => setShowGrid((v) => !v)}
        onToggleNotes={() => setShowNotes((v) => !v)}
        onPresentFromStart={() => {
          setActiveSlideIdx(0)
          setSelectedId(null)
          setEditingTextId(null)
          setPresentMode(true)
        }}
        onPresentFromCurrent={() => {
          setSelectedId(null)
          setEditingTextId(null)
          setPresentMode(true)
        }}
        onExportPng={handleExportPng}
        onPrintPdf={() => {
          window.print()
          toast.success('Opened print / PDF deck dialog')
        }}
        onExportJson={handleExportJson}
        onImportJson={(file) => void handleImportJson(file)}
      />

      {loading ? (
        <PageLoader label="Loading presentation..." />
      ) : (
        <div className="print:hidden grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[216px_1fr_270px]">
          {/* Visual Slide Sorter Sidebar */}
          <aside className="flex flex-col border-b border-border bg-muted/10 p-3 md:min-h-0 md:border-b-0 md:border-r">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Slides ({deck.slides.length})
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => addSlide('title-content')}
                title="Add slide"
                aria-label="Add slide"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="flex gap-2 overflow-x-auto md:flex-col md:overflow-y-auto">
              {deck.slides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className={cn(
                    'group flex shrink-0 flex-col gap-1.5 rounded-lg border p-2 transition-colors',
                    idx === activeSlideIdx
                      ? 'border-foreground bg-card ring-1 ring-foreground/20'
                      : 'border-border bg-background hover:border-foreground/40',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSlideIdx(idx)
                      setSelectedId(null)
                      setEditingTextId(null)
                    }}
                    className="flex flex-col items-start gap-1.5 text-left"
                  >
                    <div className="overflow-hidden rounded border border-border/70">
                      <SlideCanvasStage
                        slide={slide}
                        theme={theme}
                        scale={THUMB_SCALE}
                        interactive={false}
                      />
                    </div>
                  </button>
                  <div className="flex items-center justify-between gap-1 text-[11px] font-mono text-muted-foreground">
                    <span>{String(idx + 1).padStart(2, '0')}</span>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSlide(idx, -1)}
                        aria-label="Move slide up"
                        className="rounded p-0.5 hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === deck.slides.length - 1}
                        onClick={() => moveSlide(idx, 1)}
                        aria-label="Move slide down"
                        className="rounded p-0.5 hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={deck.slides.length <= 1}
                        onClick={() => setDeleteSlideIdx(idx)}
                        aria-label="Delete slide"
                        className="rounded p-0.5 hover:text-destructive disabled:opacity-30"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* Center Canvas + Speaker Notes */}
          <div className="flex min-h-0 flex-col bg-muted/20">
            <main className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-6">
              <div className="relative overflow-hidden rounded-lg border border-border shadow-md">
                <SlideCanvasStage
                  slide={activeSlide}
                  theme={theme}
                  scale={CANVAS_SCALE}
                  interactive
                  showGrid={showGrid}
                  stageRef={stageRef}
                  transformerRef={transformerRef}
                  editingTextId={editingTextId}
                  onSelect={(nextId) => {
                    setSelectedId(nextId)
                    if (nextId !== editingTextId) setEditingTextId(null)
                  }}
                  onEditText={(elId) => {
                    setSelectedId(elId)
                    setEditingTextId(elId)
                  }}
                  onChangeElement={(elId, attrs) => updateElement(elId, attrs)}
                />

                {/* Inline Text Editor on Double Click */}
                {editingElement && editingElement.type === 'text' && (
                  <textarea
                    autoFocus
                    value={editingElement.text ?? ''}
                    onChange={(e) =>
                      updateElement(editingElement.id, { text: e.target.value }, false)
                    }
                    onBlur={() => setEditingTextId(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setEditingTextId(null)
                    }}
                    style={{
                      position: 'absolute',
                      left: `${editingElement.x * CANVAS_SCALE}px`,
                      top: `${editingElement.y * CANVAS_SCALE}px`,
                      width: `${editingElement.width * CANVAS_SCALE}px`,
                      minHeight: `${Math.max(36, editingElement.height * CANVAS_SCALE)}px`,
                      fontSize: `${(editingElement.fontSize ?? 24) * CANVAS_SCALE}px`,
                      fontFamily: editingElement.fontFamily || 'Geist Variable, sans-serif',
                      fontWeight: editingElement.fontWeight ?? 'normal',
                      fontStyle: editingElement.fontStyle ?? 'normal',
                      textAlign: editingElement.align ?? 'left',
                      lineHeight: editingElement.lineHeight ?? 1.25,
                      color: editingElement.fill ?? theme.foreground,
                      background: editingElement.backgroundColor || 'transparent',
                    }}
                    className="resize-none rounded border border-ring p-0.5 outline-none"
                  />
                )}
              </div>
            </main>

            {showNotes && (
              <div className="border-t border-border bg-background px-4 py-2">
                <div className="mb-1 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    <StickyNote className="h-3 w-3" />
                    Speaker Notes — Slide {activeSlideIdx + 1}
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={activeSlide.notes ?? ''}
                  onChange={(e) =>
                    updateDeck(
                      (prev) => ({
                        ...prev,
                        slides: prev.slides.map((s, i) =>
                          i === activeSlideIdx ? { ...s, notes: e.target.value } : s,
                        ),
                      }),
                      false,
                    )
                  }
                  placeholder="Click to add presenter speaker notes for this slide..."
                  className="w-full resize-none rounded border border-input bg-muted/20 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            )}
          </div>

          {/* Right Properties Inspector */}
          <aside className="overflow-y-auto border-t border-border bg-background p-4 md:border-l md:border-t-0">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              Inspector
            </p>
            {selectedElement ? (
              <div className="mt-4 space-y-4">
                {selectedElement.type === 'text' && (
                  <>
                    <div className="space-y-1.5">
                      <label htmlFor="el-text" className="block text-xs font-medium">
                        Text (or double-click on canvas)
                      </label>
                      <textarea
                        id="el-text"
                        rows={3}
                        value={selectedElement.text ?? ''}
                        onChange={(e) =>
                          updateElement(selectedElement.id, { text: e.target.value })
                        }
                        className="w-full rounded-md border border-input bg-background p-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="el-font" className="block text-xs font-medium">
                        Font Family
                      </label>
                      <select
                        id="el-font"
                        value={selectedElement.fontFamily || FONT_FAMILIES[0]}
                        onChange={(e) =>
                          updateElement(selectedElement.id, { fontFamily: e.target.value })
                        }
                        className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                      >
                        {FONT_FAMILIES.map((f) => (
                          <option key={f} value={f}>
                            {f.split(',')[0].replace(/"/g, '')}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label htmlFor="el-size" className="block text-xs font-medium">
                          Font size
                        </label>
                        <input
                          id="el-size"
                          type="number"
                          min={10}
                          max={140}
                          value={selectedElement.fontSize ?? 24}
                          onChange={(e) =>
                            updateElement(selectedElement.id, {
                              fontSize: Number(e.target.value) || 24,
                            })
                          }
                          className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="el-line" className="block text-xs font-medium">
                          Line height
                        </label>
                        <input
                          id="el-line"
                          type="number"
                          step={0.1}
                          min={0.8}
                          max={3}
                          value={selectedElement.lineHeight ?? 1.25}
                          onChange={(e) =>
                            updateElement(selectedElement.id, {
                              lineHeight: Number(e.target.value) || 1.25,
                            })
                          }
                          className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <Button
                        type="button"
                        size="icon-xs"
                        variant={selectedElement.fontWeight === 'bold' ? 'default' : 'outline'}
                        aria-label="Bold"
                        onClick={() =>
                          updateElement(selectedElement.id, {
                            fontWeight: selectedElement.fontWeight === 'bold' ? 'normal' : 'bold',
                          })
                        }
                      >
                        <Bold className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant={selectedElement.fontStyle === 'italic' ? 'default' : 'outline'}
                        aria-label="Italic"
                        onClick={() =>
                          updateElement(selectedElement.id, {
                            fontStyle: selectedElement.fontStyle === 'italic' ? 'normal' : 'italic',
                          })
                        }
                      >
                        <Italic className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant={selectedElement.textDecoration === 'underline' ? 'default' : 'outline'}
                        aria-label="Underline"
                        onClick={() =>
                          updateElement(selectedElement.id, {
                            textDecoration:
                              selectedElement.textDecoration === 'underline' ? 'none' : 'underline',
                          })
                        }
                      >
                        <UnderlineIcon className="h-3.5 w-3.5" />
                      </Button>
                      <span className="mx-1 h-4 w-px bg-border" />
                      <Button
                        type="button"
                        size="icon-xs"
                        variant={(selectedElement.align ?? 'left') === 'left' ? 'default' : 'outline'}
                        aria-label="Align text left"
                        onClick={() => updateElement(selectedElement.id, { align: 'left' })}
                      >
                        <AlignLeft className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant={selectedElement.align === 'center' ? 'default' : 'outline'}
                        aria-label="Align text center"
                        onClick={() => updateElement(selectedElement.id, { align: 'center' })}
                      >
                        <AlignCenter className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant={selectedElement.align === 'right' ? 'default' : 'outline'}
                        aria-label="Align text right"
                        onClick={() => updateElement(selectedElement.id, { align: 'right' })}
                      >
                        <AlignRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label htmlFor="el-box-bg" className="block text-xs font-medium">
                          Box Fill
                        </label>
                        <input
                          id="el-box-bg"
                          type="color"
                          value={selectedElement.backgroundColor || '#ffffff'}
                          onChange={(e) =>
                            updateElement(selectedElement.id, { backgroundColor: e.target.value })
                          }
                          className="h-8 w-full cursor-pointer rounded border border-input bg-background p-0.5"
                        />
                      </div>
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          className="h-8 w-full"
                          onClick={() =>
                            updateElement(selectedElement.id, { backgroundColor: undefined })
                          }
                        >
                          Clear Fill
                        </Button>
                      </div>
                    </div>
                  </>
                )}

                {selectedElement.type === 'table' && selectedElement.tableData && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-xs font-medium">
                        <Grid2x2 className="h-3.5 w-3.5" />
                        Table Cells
                      </span>
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            const rows = selectedElement.tableData!.rows
                            const cols = rows[0]?.length ?? 2
                            updateElement(selectedElement.id, {
                              tableData: {
                                ...selectedElement.tableData!,
                                rows: [...rows, Array.from({ length: cols }, () => '')],
                              },
                            })
                          }}
                        >
                          + Row
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            const rows = selectedElement.tableData!.rows
                            updateElement(selectedElement.id, {
                              tableData: {
                                ...selectedElement.tableData!,
                                rows: rows.map((r) => [...r, '']),
                              },
                            })
                          }}
                        >
                          + Col
                        </Button>
                      </div>
                    </div>
                    <div className="max-h-48 space-y-1 overflow-y-auto rounded border border-border p-1.5">
                      {selectedElement.tableData.rows.map((row, rIdx) => (
                        <div key={rIdx} className="flex gap-1">
                          {row.map((cell, cIdx) => (
                            <input
                              key={`${rIdx}-${cIdx}`}
                              type="text"
                              value={cell}
                              onChange={(e) => {
                                const nextRows = selectedElement.tableData!.rows.map((r, ri) =>
                                  ri === rIdx
                                    ? r.map((v, ci) => (ci === cIdx ? e.target.value : v))
                                    : r,
                                )
                                updateElement(selectedElement.id, {
                                  tableData: { ...selectedElement.tableData!, rows: nextRows },
                                })
                              }}
                              className="h-6 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[11px]"
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedElement.type === 'image' && (
                  <div className="space-y-1.5">
                    <label htmlFor="el-img-src" className="block text-xs font-medium">
                      Image URL
                    </label>
                    <input
                      id="el-img-src"
                      type="url"
                      value={selectedElement.src ?? ''}
                      onChange={(e) => updateElement(selectedElement.id, { src: e.target.value })}
                      className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                    />
                  </div>
                )}

                {selectedElement.type !== 'image' &&
                  selectedElement.type !== 'table' &&
                  selectedElement.type !== 'line' && (
                    <div className="space-y-1.5">
                      <label htmlFor="el-color" className="block text-xs font-medium">
                        {selectedElement.type === 'text' ? 'Text Color' : 'Fill Color'}
                      </label>
                      <input
                        id="el-color"
                        type="color"
                        value={
                          selectedElement.fill && selectedElement.fill !== 'transparent'
                            ? selectedElement.fill
                            : theme.foreground
                        }
                        onChange={(e) =>
                          updateElement(selectedElement.id, { fill: e.target.value })
                        }
                        className="h-8 w-full cursor-pointer rounded border border-input bg-background p-0.5"
                      />
                    </div>
                  )}

                {selectedElement.type !== 'text' &&
                  selectedElement.type !== 'image' &&
                  selectedElement.type !== 'table' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label htmlFor="el-stroke" className="block text-xs font-medium">
                          Border / Stroke
                        </label>
                        <input
                          id="el-stroke"
                          type="color"
                          value={selectedElement.stroke || theme.foreground}
                          onChange={(e) =>
                            updateElement(selectedElement.id, { stroke: e.target.value })
                          }
                          className="h-8 w-full cursor-pointer rounded border border-input bg-background p-0.5"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="el-stroke-w" className="block text-xs font-medium">
                          Stroke Width
                        </label>
                        <input
                          id="el-stroke-w"
                          type="number"
                          min={0}
                          max={24}
                          value={selectedElement.strokeWidth ?? (selectedElement.type === 'line' ? 4 : 0)}
                          onChange={(e) =>
                            updateElement(selectedElement.id, {
                              strokeWidth: Number(e.target.value) || 0,
                            })
                          }
                          className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                        />
                      </div>
                    </div>
                  )}

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="el-opacity" className="block text-xs font-medium">
                      Opacity ({Math.round((selectedElement.opacity ?? 1) * 100)}%)
                    </label>
                    <input
                      id="el-opacity"
                      type="range"
                      min={10}
                      max={100}
                      value={Math.round((selectedElement.opacity ?? 1) * 100)}
                      onChange={(e) =>
                        updateElement(selectedElement.id, { opacity: Number(e.target.value) / 100 })
                      }
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="el-rot" className="block text-xs font-medium">
                      Rotation (°)
                    </label>
                    <input
                      id="el-rot"
                      type="number"
                      min={-360}
                      max={360}
                      value={Math.round(selectedElement.rotation ?? 0)}
                      onChange={(e) =>
                        updateElement(selectedElement.id, {
                          rotation: Number(e.target.value) || 0,
                        })
                      }
                      className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={duplicateSelectedElement}
                    className="flex-1 text-xs"
                  >
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                    Duplicate
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={deleteSelectedElement}
                    className="flex-1 text-xs text-destructive hover:text-destructive"
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-xs text-muted-foreground">
                <p>Select an element on the slide to customize typography, shapes, colors, or animations.</p>
                <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-1.5">
                  <p className="font-medium text-foreground">Quick Tips</p>
                  <p>• Double-click text to edit directly on the canvas.</p>
                  <p>• Use Arrow keys (or Shift+Arrow) to nudge elements.</p>
                  <p>• Press Ctrl+D to duplicate or F5 to present.</p>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Print-only handout / PDF export pages */}
      <div className="hidden print:block">
        {deck.slides.map((slide) => (
          <div key={slide.id} className="mb-8 break-after-page">
            <SlideCanvasStage slide={slide} theme={theme} scale={0.75} interactive={false} />
          </div>
        ))}
      </div>

      {/* Full-screen Present Mode */}
      {presentMode && (
        <div
          ref={presentContainerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Presentation mode"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black p-6"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide.id}
              initial={slideMotionVariants.initial}
              animate={slideMotionVariants.animate}
              exit={slideMotionVariants.exit}
              transition={{ duration: transition === 'none' ? 0 : 0.28 }}
              className="overflow-hidden rounded-lg shadow-2xl"
            >
              <SlideCanvasStage
                slide={activeSlide}
                theme={theme}
                scale={1}
                interactive={false}
                animateEntrance
              />
            </motion.div>
          </AnimatePresence>

          {presentNotesOpen && activeSlide.notes && (
            <div className="mt-4 max-w-2xl rounded-lg border border-white/15 bg-neutral-900/95 px-4 py-2.5 text-xs text-neutral-200">
              {activeSlide.notes}
            </div>
          )}

          <div className="mt-5 flex items-center gap-3 rounded-full border border-white/15 bg-neutral-900/90 px-4 py-1.5 text-xs text-white">
            <button
              type="button"
              disabled={activeSlideIdx === 0}
              onClick={() => setActiveSlideIdx((i) => Math.max(0, i - 1))}
              aria-label="Previous slide"
              className="rounded p-1 hover:bg-white/10 disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-mono">
              {activeSlideIdx + 1} / {deck.slides.length}
            </span>
            <button
              type="button"
              disabled={activeSlideIdx === deck.slides.length - 1}
              onClick={() => setActiveSlideIdx((i) => Math.min(deck.slides.length - 1, i + 1))}
              aria-label="Next slide"
              className="rounded p-1 hover:bg-white/10 disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="h-3.5 w-px bg-white/20" />
            <button
              type="button"
              onClick={() => setPresentNotesOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 hover:bg-white/10"
            >
              <StickyNote className="h-3.5 w-3.5" />
              Notes
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 hover:bg-white/10"
            >
              <Expand className="h-3.5 w-3.5" />
              Fullscreen
            </button>
            <button
              type="button"
              onClick={() => {
                if (document.fullscreenElement) {
                  void document.exitFullscreen()
                }
                setPresentMode(false)
              }}
              aria-label="Exit presentation"
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteSlideIdx !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteSlideIdx(null)
        }}
        title={`Delete slide ${(deleteSlideIdx ?? 0) + 1}?`}
        description="This removes the slide and all elements on it from your deck. Use Undo if you change your mind."
        confirmLabel="Delete slide"
        variant="destructive"
        onConfirm={() => {
          if (deleteSlideIdx !== null) confirmDeleteSlide(deleteSlideIdx)
        }}
      />

      <ConfirmDialog
        open={pendingLayout !== null}
        onOpenChange={(open) => {
          if (!open) setPendingLayout(null)
        }}
        title="Replace slide elements with new layout?"
        description="Applying this layout replaces the current slide's elements. You can undo with Ctrl+Z if needed."
        confirmLabel="Apply layout"
        onConfirm={() => {
          if (pendingLayout) {
            applyLayoutToActiveSlide(pendingLayout)
            setPendingLayout(null)
          }
        }}
      />
    </div>
  )
}
