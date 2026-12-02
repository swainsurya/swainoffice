import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpToLine,
  Circle as CircleIcon,
  Clipboard,
  Copy,
  Diamond,
  FileDown,
  FileUp,
  Grid,
  ImageIcon,
  Layers,
  LayoutTemplate,
  Maximize2,
  Minus,
  Palette,
  Play,
  Plus,
  Printer,
  Redo2,
  Shapes,
  Sparkles,
  Square,
  SquareRoundCorner,
  Star,
  StickyNote,
  Table2,
  Trash2,
  Triangle,
  Type,
  Undo2,
} from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  SLIDE_LAYOUTS,
  SLIDE_THEMES,
  type ElementAnimation,
  type SlideElement,
  type SlideElementType,
  type SlideLayoutId,
  type SlideThemeId,
  type SlideTransition,
} from '@/features/editors/slides/slidesTypes'
import { cn } from '@/lib/utils'

interface SlidesRibbonProps {
  canUndo: boolean
  canRedo: boolean
  hasSelection: boolean
  hasClipboard: boolean
  selectedElement: SlideElement | null
  currentTheme: SlideThemeId
  slideBackground?: string
  slideTransition: SlideTransition
  showGrid: boolean
  showNotes: boolean
  onUndo: () => void
  onRedo: () => void
  onAddSlide: (layout: SlideLayoutId) => void
  onDuplicateSlide: () => void
  onApplyLayout: (layout: SlideLayoutId) => void
  onAddElement: (type: SlideElementType, options?: { src?: string; rows?: number; cols?: number }) => void
  onCopyElement: () => void
  onPasteElement: () => void
  onDuplicateElement: () => void
  onDeleteElement: () => void
  onReorderElement: (mode: 'front' | 'forward' | 'backward' | 'back') => void
  onAlignElement: (align: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void
  onChangeTheme: (theme: SlideThemeId) => void
  onChangeSlideBackground: (color: string | undefined) => void
  onApplyBackgroundToAll: () => void
  onChangeTransition: (transition: SlideTransition) => void
  onApplyTransitionToAll: () => void
  onChangeElementAnimation: (animation: ElementAnimation) => void
  onToggleGrid: () => void
  onToggleNotes: () => void
  onPresentFromStart: () => void
  onPresentFromCurrent: () => void
  onExportPng: () => void
  onPrintPdf: () => void
  onExportJson: () => void
  onImportJson: (file: File) => void
}

const SLIDE_BG_SWATCHES = ['#ffffff', '#fafafa', '#f8fafc', '#fefce8', '#eff6ff', '#0a0a0a', '#0f172a', '#1e1b4b']

export function SlidesRibbon({
  canUndo,
  canRedo,
  hasSelection,
  hasClipboard,
  selectedElement,
  currentTheme,
  slideBackground,
  slideTransition,
  showGrid,
  showNotes,
  onUndo,
  onRedo,
  onAddSlide,
  onDuplicateSlide,
  onApplyLayout,
  onAddElement,
  onCopyElement,
  onPasteElement,
  onDuplicateElement,
  onDeleteElement,
  onReorderElement,
  onAlignElement,
  onChangeTheme,
  onChangeSlideBackground,
  onApplyBackgroundToAll,
  onChangeTransition,
  onApplyTransitionToAll,
  onChangeElementAnimation,
  onToggleGrid,
  onToggleNotes,
  onPresentFromStart,
  onPresentFromCurrent,
  onExportPng,
  onPrintPdf,
  onExportJson,
  onImportJson,
}: SlidesRibbonProps) {
  const [imageDialogOpen, setImageDialogOpen] = useState(false)
  const [imageUrl, setImageUrl] = useState('')
  const [tablePopoverOpen, setTablePopoverOpen] = useState(false)
  const [tableRows, setTableRows] = useState(3)
  const [tableCols, setTableCols] = useState(3)

  const imageFileRef = useRef<HTMLInputElement>(null)
  const jsonFileRef = useRef<HTMLInputElement>(null)

  const handleImageFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Please choose an image smaller than 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onAddElement('image', { src: reader.result })
        setImageDialogOpen(false)
        toast.success('Image added to slide')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleJsonUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) onImportJson(file)
  }

  return (
    <>
      <div className="print:hidden border-b border-border bg-background px-4 py-1.5">
        <Tabs defaultValue="home">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <TabsList variant="line" className="h-7">
              <TabsTrigger value="home" className="h-6 px-2.5 text-xs">
                Home
              </TabsTrigger>
              <TabsTrigger value="insert" className="h-6 px-2.5 text-xs">
                Insert
              </TabsTrigger>
              <TabsTrigger value="design" className="h-6 px-2.5 text-xs">
                Design
              </TabsTrigger>
              <TabsTrigger value="animations" className="h-6 px-2.5 text-xs">
                Transitions &amp; Animations
              </TabsTrigger>
              <TabsTrigger value="slideshow" className="h-6 px-2.5 text-xs">
                Slide Show &amp; Export
              </TabsTrigger>
            </TabsList>

            <div className="hidden items-center gap-1.5 sm:flex">
              <Button
                type="button"
                variant={showNotes ? 'default' : 'outline'}
                size="xs"
                className="h-7 text-xs"
                onClick={onToggleNotes}
              >
                <StickyNote className="mr-1 h-3.5 w-3.5" />
                Notes
              </Button>
              <Button
                type="button"
                variant={showGrid ? 'default' : 'outline'}
                size="xs"
                className="h-7 text-xs"
                onClick={onToggleGrid}
              >
                <Grid className="mr-1 h-3.5 w-3.5" />
                Grid
              </Button>
            </div>
          </div>

          {/* HOME */}
          <TabsContent value="home" className="pt-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                disabled={!canUndo}
                onClick={onUndo}
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                disabled={!canRedo}
                onClick={onRedo}
                title="Redo (Ctrl+Y)"
                aria-label="Redo"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </Button>

              <Separator orientation="vertical" className="mx-0.5 h-5" />

              {/* New Slide with Layout */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline" size="xs" className="h-7 text-xs">
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    New Slide
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>Choose Layout</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {SLIDE_LAYOUTS.map((layout) => (
                    <DropdownMenuItem key={layout.id} onClick={() => onAddSlide(layout.id)}>
                      {layout.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={onDuplicateSlide}
              >
                <Copy className="mr-1 h-3.5 w-3.5" />
                Duplicate Slide
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline" size="xs" className="h-7 text-xs">
                    <LayoutTemplate className="mr-1 h-3.5 w-3.5" />
                    Layout
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>Apply Layout</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {SLIDE_LAYOUTS.map((layout) => (
                    <DropdownMenuItem key={layout.id} onClick={() => onApplyLayout(layout.id)}>
                      {layout.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <Separator orientation="vertical" className="mx-0.5 h-5" />

              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={() => onAddElement('text')}
              >
                <Type className="mr-1 h-3.5 w-3.5" />
                Text Box
              </Button>

              <Separator orientation="vertical" className="mx-0.5 h-5" />

              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                disabled={!hasSelection}
                onClick={onCopyElement}
                title="Copy element (Ctrl+C)"
                aria-label="Copy element"
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                disabled={!hasClipboard}
                onClick={onPasteElement}
                title="Paste element (Ctrl+V)"
                aria-label="Paste element"
              >
                <Clipboard className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                disabled={!hasSelection}
                onClick={onDuplicateElement}
                title="Duplicate element (Ctrl+D)"
              >
                Duplicate
              </Button>

              {/* Arrange */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="h-7 text-xs"
                    disabled={!hasSelection}
                  >
                    <Layers className="mr-1 h-3.5 w-3.5" />
                    Arrange
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => onReorderElement('front')}>
                    <ArrowUpToLine className="mr-2 h-3.5 w-3.5" />
                    Bring to Front
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onReorderElement('forward')}>
                    Bring Forward
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onReorderElement('backward')}>
                    Send Backward
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onReorderElement('back')}>
                    <ArrowDownToLine className="mr-2 h-3.5 w-3.5" />
                    Send to Back
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Align */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="h-7 text-xs"
                    disabled={!hasSelection}
                  >
                    Align
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => onAlignElement('left')}>
                    <AlignStartVertical className="mr-2 h-3.5 w-3.5" />
                    Align Left
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onAlignElement('center')}>
                    <AlignCenterVertical className="mr-2 h-3.5 w-3.5" />
                    Align Center
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onAlignElement('right')}>
                    <AlignEndVertical className="mr-2 h-3.5 w-3.5" />
                    Align Right
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onAlignElement('top')}>
                    <AlignStartHorizontal className="mr-2 h-3.5 w-3.5" />
                    Align Top
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onAlignElement('middle')}>
                    <AlignCenterHorizontal className="mr-2 h-3.5 w-3.5" />
                    Align Middle
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onAlignElement('bottom')}>
                    <AlignEndHorizontal className="mr-2 h-3.5 w-3.5" />
                    Align Bottom
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                disabled={!hasSelection}
                onClick={onDeleteElement}
                title="Delete element (Delete)"
                aria-label="Delete selected element"
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </TabsContent>

          {/* INSERT */}
          <TabsContent value="insert" className="pt-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={() => onAddElement('text')}
              >
                <Type className="mr-1 h-3.5 w-3.5" />
                Text Box
              </Button>

              <Popover>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="xs" className="h-7 text-xs">
                    <Shapes className="mr-1 h-3.5 w-3.5" />
                    Shapes
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-60 p-3">
                  <p className="mb-2 text-xs font-medium">Insert Shape</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="justify-start"
                      onClick={() => onAddElement('rect')}
                    >
                      <Square className="mr-1.5 h-3.5 w-3.5" />
                      Rectangle
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="justify-start"
                      onClick={() => onAddElement('round-rect')}
                    >
                      <SquareRoundCorner className="mr-1.5 h-3.5 w-3.5" />
                      Rounded
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="justify-start"
                      onClick={() => onAddElement('circle')}
                    >
                      <CircleIcon className="mr-1.5 h-3.5 w-3.5" />
                      Circle / Oval
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="justify-start"
                      onClick={() => onAddElement('triangle')}
                    >
                      <Triangle className="mr-1.5 h-3.5 w-3.5" />
                      Triangle
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="justify-start"
                      onClick={() => onAddElement('diamond')}
                    >
                      <Diamond className="mr-1.5 h-3.5 w-3.5" />
                      Diamond
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="justify-start"
                      onClick={() => onAddElement('star')}
                    >
                      <Star className="mr-1.5 h-3.5 w-3.5" />
                      Star
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="justify-start"
                      onClick={() => onAddElement('arrow')}
                    >
                      <ArrowRight className="mr-1.5 h-3.5 w-3.5" />
                      Arrow
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="justify-start"
                      onClick={() => onAddElement('line')}
                    >
                      <Minus className="mr-1.5 h-3.5 w-3.5" />
                      Line
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>

              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={() => {
                  setImageUrl('')
                  setImageDialogOpen(true)
                }}
              >
                <ImageIcon className="mr-1 h-3.5 w-3.5" />
                Image
              </Button>

              <Popover open={tablePopoverOpen} onOpenChange={setTablePopoverOpen}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="xs" className="h-7 text-xs">
                    <Table2 className="mr-1 h-3.5 w-3.5" />
                    Table
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-56 p-3">
                  <p className="mb-2 text-xs font-medium">Insert Table</p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 text-xs">
                      <span className="text-muted-foreground">Rows</span>
                      <input
                        type="number"
                        min={2}
                        max={8}
                        value={tableRows}
                        onChange={(e) => setTableRows(Number(e.target.value) || 3)}
                        className="h-7 w-full rounded border border-input bg-background px-2 text-xs"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-muted-foreground">Columns</span>
                      <input
                        type="number"
                        min={2}
                        max={6}
                        value={tableCols}
                        onChange={(e) => setTableCols(Number(e.target.value) || 3)}
                        className="h-7 w-full rounded border border-input bg-background px-2 text-xs"
                      />
                    </label>
                  </div>
                  <Button
                    type="button"
                    size="xs"
                    className="mt-3 w-full"
                    onClick={() => {
                      onAddElement('table', { rows: tableRows, cols: tableCols })
                      setTablePopoverOpen(false)
                    }}
                  >
                    Insert {tableRows} × {tableCols} Table
                  </Button>
                </PopoverContent>
              </Popover>
            </div>
          </TabsContent>

          {/* DESIGN */}
          <TabsContent value="design" className="pt-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Theme</span>
                <Select
                  value={currentTheme}
                  onValueChange={(val) => onChangeTheme(val as SlideThemeId)}
                >
                  <SelectTrigger size="sm" className="h-7 w-[145px] text-xs" aria-label="Slide theme">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(SLIDE_THEMES).map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full border border-border"
                            style={{ backgroundColor: t.background }}
                          />
                          {t.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Separator orientation="vertical" className="h-5" />

              <Popover>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="xs" className="h-7 text-xs">
                    <span
                      className="mr-1.5 h-3 w-3 rounded-xs border border-border"
                      style={{
                        backgroundColor: slideBackground || SLIDE_THEMES[currentTheme].background,
                      }}
                    />
                    Slide Background
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-56 p-3">
                  <p className="mb-2 text-xs font-medium">Slide Background</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {SLIDE_BG_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Set slide background ${hex}`}
                        onClick={() => onChangeSlideBackground(hex)}
                        className={cn(
                          'h-6 rounded border border-border',
                          slideBackground === hex && 'ring-2 ring-ring',
                        )}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border pt-2">
                    <input
                      type="color"
                      aria-label="Custom background color"
                      value={slideBackground || SLIDE_THEMES[currentTheme].background}
                      onChange={(e) => onChangeSlideBackground(e.target.value)}
                      className="h-7 w-12 cursor-pointer rounded border border-border bg-transparent p-0.5"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => onChangeSlideBackground(undefined)}
                    >
                      Use Theme
                    </Button>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="mt-2 w-full"
                    onClick={onApplyBackgroundToAll}
                  >
                    Apply Background to All
                  </Button>
                </PopoverContent>
              </Popover>
            </div>
          </TabsContent>

          {/* TRANSITIONS & ANIMATIONS */}
          <TabsContent value="animations" className="pt-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Slide Transition</span>
                <Select
                  value={slideTransition}
                  onValueChange={(val) => onChangeTransition(val as SlideTransition)}
                >
                  <SelectTrigger size="sm" className="h-7 w-[115px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="fade">Fade</SelectItem>
                    <SelectItem value="slide">Slide</SelectItem>
                    <SelectItem value="zoom">Zoom</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  className="h-7 text-xs"
                  onClick={onApplyTransitionToAll}
                >
                  Apply to All
                </Button>
              </div>

              <Separator orientation="vertical" className="h-5" />

              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Element Animation</span>
                <Select
                  disabled={!selectedElement}
                  value={selectedElement?.animation ?? 'none'}
                  onValueChange={(val) => onChangeElementAnimation(val as ElementAnimation)}
                >
                  <SelectTrigger size="sm" className="h-7 w-[120px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="fade">Fade In</SelectItem>
                    <SelectItem value="slide-up">Slide Up</SelectItem>
                    <SelectItem value="zoom">Zoom In</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </TabsContent>

          {/* SLIDE SHOW & EXPORT */}
          <TabsContent value="slideshow" className="pt-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="xs"
                className="h-7 text-xs"
                onClick={onPresentFromStart}
              >
                <Play className="mr-1 h-3.5 w-3.5" />
                From Beginning (F5)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={onPresentFromCurrent}
              >
                <Maximize2 className="mr-1 h-3.5 w-3.5" />
                From Current Slide
              </Button>

              <Separator orientation="vertical" className="mx-0.5 h-5" />

              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={onExportPng}
              >
                <FileDown className="mr-1 h-3.5 w-3.5" />
                Export Slide PNG
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={onPrintPdf}
              >
                <Printer className="mr-1 h-3.5 w-3.5" />
                Print / PDF Deck
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={onExportJson}
              >
                Export JSON
              </Button>
              <input
                ref={jsonFileRef}
                type="file"
                accept=".json,application/json"
                onChange={handleJsonUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={() => jsonFileRef.current?.click()}
              >
                <FileUp className="mr-1 h-3.5 w-3.5" />
                Import JSON
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Image Insert Dialog */}
      <Dialog open={imageDialogOpen} onOpenChange={setImageDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Insert Slide Image</DialogTitle>
            <DialogDescription>Paste an image URL or upload an image file.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <input
              type="url"
              autoFocus
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/image.png"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="flex items-center justify-between rounded-lg border border-dashed border-border p-3">
              <span className="text-xs text-muted-foreground">Upload local image (max 2 MB)</span>
              <input
                ref={imageFileRef}
                type="file"
                accept="image/*"
                onChange={handleImageFileUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => imageFileRef.current?.click()}
              >
                Choose File
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setImageDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (imageUrl.trim()) {
                  onAddElement('image', { src: imageUrl.trim() })
                  toast.success('Image added to slide')
                }
                setImageDialogOpen(false)
              }}
            >
              Insert
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
