import type { Editor } from '@tiptap/core'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CalendarClock,
  CaseSensitive,
  CheckSquare,
  Code,
  Columns2,
  Eraser,
  FileCode2,
  FileDown,
  FileText,
  FileUp,
  Heading,
  Highlighter,
  ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTree,
  Merge,
  Minus,
  Palette,
  PanelTop,
  Plus,
  Printer,
  Quote,
  Redo2,
  Rows2,
  Ruler,
  Search,
  SeparatorHorizontal,
  Sparkles,
  Split,
  Strikethrough,
  Subscript,
  Superscript,
  Table as TableIcon,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  ZoomIn,
} from 'lucide-react'
import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  changeSelectionCase,
  type CaseTransformMode,
  type DocMargins,
  type DocOrientation,
  type DocPageSetup,
  type DocPageSize,
} from '@/features/editors/doc/docExtensions'
import { cn } from '@/lib/utils'

const FONT_FAMILIES = [
  { label: 'Default (Geist)', value: 'default' },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Times New Roman', value: '"Times New Roman", serif' },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
  { label: 'Trebuchet MS', value: '"Trebuchet MS", sans-serif' },
  { label: 'Courier New', value: '"Courier New", monospace' },
]

const FONT_SIZES = ['10px', '11px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '36px', '48px', '72px']

const LINE_SPACINGS = [
  { label: '1.0 (Single)', value: '1' },
  { label: '1.15', value: '1.15' },
  { label: '1.5', value: '1.5' },
  { label: '2.0 (Double)', value: '2' },
  { label: '2.5', value: '2.5' },
]

const TEXT_COLORS = [
  '#000000',
  '#374151',
  '#6b7280',
  '#dc2626',
  '#ea580c',
  '#ca8a04',
  '#16a34a',
  '#0d9488',
  '#2563eb',
  '#4f46e5',
  '#9333ea',
  '#db2777',
]

const HIGHLIGHT_COLORS = [
  { label: 'Yellow', value: '#fef08a' },
  { label: 'Green', value: '#bbf7d0' },
  { label: 'Cyan', value: '#a5f3fc' },
  { label: 'Pink', value: '#fbcfe8' },
  { label: 'Orange', value: '#fed7aa' },
  { label: 'Purple', value: '#e9d5ff' },
]

const PAGE_COLORS = [
  { label: 'Theme Default', value: '' },
  { label: 'Pure White', value: '#ffffff' },
  { label: 'Warm Paper', value: '#faf7f0' },
  { label: 'Soft Blue', value: '#f4f8ff' },
  { label: 'Soft Mint', value: '#f2fbf5' },
]

const SYMBOLS = ['©', '®', '™', '§', '°', '±', '×', '÷', '≠', '≤', '≥', '→', '←', '↔', '•', '—', '€', '£', '₹', '¥', '✓', '★']

interface DocRibbonProps {
  editor: Editor
  pageSetup: DocPageSetup
  onUpdatePageSetup: (patch: Partial<DocPageSetup>) => void
  zoom: number
  onZoomChange: (zoom: number) => void
  showRuler: boolean
  onToggleRuler: () => void
  showOutline: boolean
  onToggleOutline: () => void
  findOpen: boolean
  onToggleFind: () => void
  onOpenStats: () => void
  onExportPdf: () => void
  onExportWordDoc: () => void
  onExportHtml: () => void
  onExportText: () => void
  onImportDocument: (file: File) => void
  onClearDocument: () => void
}

function RibbonBtn({
  active,
  disabled,
  label,
  onClick,
  children,
}: {
  active?: boolean
  disabled?: boolean
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          aria-pressed={active}
          className={cn(
            'inline-flex h-7 min-w-7 items-center justify-center gap-1 rounded px-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40',
            active
              ? 'bg-foreground text-background'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground',
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  )
}

export function DocRibbon({
  editor,
  pageSetup,
  onUpdatePageSetup,
  zoom,
  onZoomChange,
  showRuler,
  onToggleRuler,
  showOutline,
  onToggleOutline,
  findOpen,
  onToggleFind,
  onOpenStats,
  onExportPdf,
  onExportWordDoc,
  onExportHtml,
  onExportText,
  onImportDocument,
  onClearDocument,
}: DocRibbonProps) {
  const [linkDialogOpen, setLinkDialogOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [imageDialogOpen, setImageDialogOpen] = useState(false)
  const [imageUrl, setImageUrl] = useState('')
  const [headerFooterOpen, setHeaderFooterOpen] = useState(false)
  const [headerDraft, setHeaderDraft] = useState(pageSetup.headerText)
  const [footerDraft, setFooterDraft] = useState(pageSetup.footerText)
  const [pageNumbersDraft, setPageNumbersDraft] = useState(pageSetup.showPageNumbers)
  const [tableHover, setTableHover] = useState<{ r: number; c: number }>({ r: 3, c: 3 })
  const [tablePopoverOpen, setTablePopoverOpen] = useState(false)
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false)
  const [deleteTableConfirmOpen, setDeleteTableConfirmOpen] = useState(false)

  const imageFileInputRef = useRef<HTMLInputElement>(null)
  const docImportInputRef = useRef<HTMLInputElement>(null)

  const currentStyleValue = editor.isActive('heading', { level: 1 })
    ? 'h1'
    : editor.isActive('heading', { level: 2 })
      ? 'h2'
      : editor.isActive('heading', { level: 3 })
        ? 'h3'
        : editor.isActive('heading', { level: 4 })
          ? 'h4'
          : editor.isActive('blockquote')
            ? 'blockquote'
            : editor.isActive('codeBlock')
              ? 'codeBlock'
              : 'paragraph'

  const currentFontFamily = (editor.getAttributes('textStyle').fontFamily as string | undefined) || 'default'
  const currentFontSize = (editor.getAttributes('textStyle').fontSize as string | undefined) || 'default'
  const currentColor = (editor.getAttributes('textStyle').color as string | undefined) || '#000000'

  const applyStylePreset = (val: string) => {
    const chain = editor.chain().focus()
    switch (val) {
      case 'h1':
        chain.setHeading({ level: 1 }).run()
        break
      case 'h2':
        chain.setHeading({ level: 2 }).run()
        break
      case 'h3':
        chain.setHeading({ level: 3 }).run()
        break
      case 'h4':
        chain.setHeading({ level: 4 }).run()
        break
      case 'blockquote':
        chain.toggleBlockquote().run()
        break
      case 'codeBlock':
        chain.toggleCodeBlock().run()
        break
      default:
        chain.setParagraph().run()
        break
    }
  }

  const handleCaseTransform = (mode: CaseTransformMode) => {
    const changed = changeSelectionCase(editor, mode)
    if (!changed) {
      toast.info('Select text first to change its case.')
    }
  }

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
        editor.chain().focus().setImage({ src: reader.result }).run()
        setImageDialogOpen(false)
        toast.success('Image inserted')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleDocImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) onImportDocument(file)
  }

  const openHeaderFooterDialog = () => {
    setHeaderDraft(pageSetup.headerText)
    setFooterDraft(pageSetup.footerText)
    setPageNumbersDraft(pageSetup.showPageNumbers)
    setHeaderFooterOpen(true)
  }

  return (
    <>
      <div className="print:hidden sticky top-13 z-20 border-b border-border bg-background/95 backdrop-blur-sm">
        <Tabs defaultValue="home" className="mx-auto max-w-6xl px-4 py-1.5">
          <div className="flex items-center justify-between gap-2">
            <TabsList variant="line" className="h-7">
              <TabsTrigger value="home" className="h-6 px-2.5 text-xs">
                Home
              </TabsTrigger>
              <TabsTrigger value="insert" className="h-6 px-2.5 text-xs">
                Insert
              </TabsTrigger>
              <TabsTrigger value="layout" className="h-6 px-2.5 text-xs">
                Layout
              </TabsTrigger>
              <TabsTrigger value="review" className="h-6 px-2.5 text-xs">
                Review
              </TabsTrigger>
              <TabsTrigger value="file" className="h-6 px-2.5 text-xs">
                File &amp; Export
              </TabsTrigger>
            </TabsList>

            <div className="hidden items-center gap-1 sm:flex">
              <RibbonBtn
                label="Find & Replace (Ctrl+F)"
                active={findOpen}
                onClick={onToggleFind}
              >
                <Search className="h-3.5 w-3.5" />
                <span>Find</span>
              </RibbonBtn>
              <RibbonBtn
                label="Document Outline"
                active={showOutline}
                onClick={onToggleOutline}
              >
                <ListTree className="h-3.5 w-3.5" />
                <span>Outline</span>
              </RibbonBtn>
            </div>
          </div>

          {/* HOME TAB */}
          <TabsContent value="home" className="pt-1.5">
            <div className="flex flex-wrap items-center gap-1">
              <RibbonBtn
                label="Undo (Ctrl+Z)"
                disabled={!editor.can().undo()}
                onClick={() => editor.chain().focus().undo().run()}
              >
                <Undo2 className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Redo (Ctrl+Y)"
                disabled={!editor.can().redo()}
                onClick={() => editor.chain().focus().redo().run()}
              >
                <Redo2 className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Clear formatting"
                onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
              >
                <Eraser className="h-3.5 w-3.5" />
              </RibbonBtn>

              <Separator orientation="vertical" className="mx-1 h-5" />

              <Select value={currentStyleValue} onValueChange={applyStylePreset}>
                <SelectTrigger size="sm" className="h-7 w-[118px] text-xs" aria-label="Text style">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="paragraph">Normal text</SelectItem>
                  <SelectItem value="h1">Heading 1</SelectItem>
                  <SelectItem value="h2">Heading 2</SelectItem>
                  <SelectItem value="h3">Heading 3</SelectItem>
                  <SelectItem value="h4">Heading 4</SelectItem>
                  <SelectItem value="blockquote">Quote</SelectItem>
                  <SelectItem value="codeBlock">Code Block</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={currentFontFamily}
                onValueChange={(val) => {
                  if (val === 'default') {
                    editor.chain().focus().unsetFontFamily().run()
                  } else {
                    editor.chain().focus().setFontFamily(val).run()
                  }
                }}
              >
                <SelectTrigger size="sm" className="h-7 w-[132px] text-xs" aria-label="Font family">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FONT_FAMILIES.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={currentFontSize}
                onValueChange={(val) => {
                  if (val === 'default') {
                    editor.chain().focus().unsetFontSize().run()
                  } else {
                    editor.chain().focus().setFontSize(val).run()
                  }
                }}
              >
                <SelectTrigger size="sm" className="h-7 w-[76px] text-xs" aria-label="Font size">
                  <SelectValue placeholder="Size" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Auto</SelectItem>
                  {FONT_SIZES.map((sz) => (
                    <SelectItem key={sz} value={sz}>
                      {sz.replace('px', '')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Separator orientation="vertical" className="mx-1 h-5" />

              <RibbonBtn
                label="Bold (Ctrl+B)"
                active={editor.isActive('bold')}
                onClick={() => editor.chain().focus().toggleBold().run()}
              >
                <Bold className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Italic (Ctrl+I)"
                active={editor.isActive('italic')}
                onClick={() => editor.chain().focus().toggleItalic().run()}
              >
                <Italic className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Underline (Ctrl+U)"
                active={editor.isActive('underline')}
                onClick={() => editor.chain().focus().toggleUnderline().run()}
              >
                <UnderlineIcon className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Strikethrough"
                active={editor.isActive('strike')}
                onClick={() => editor.chain().focus().toggleStrike().run()}
              >
                <Strikethrough className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Subscript"
                active={editor.isActive('subscript')}
                onClick={() => editor.chain().focus().toggleSubscript().run()}
              >
                <Subscript className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Superscript"
                active={editor.isActive('superscript')}
                onClick={() => editor.chain().focus().toggleSuperscript().run()}
              >
                <Superscript className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Inline code"
                active={editor.isActive('code')}
                onClick={() => editor.chain().focus().toggleCode().run()}
              >
                <Code className="h-3.5 w-3.5" />
              </RibbonBtn>

              {/* Text Color Popover */}
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Text color"
                    title="Text color"
                    className="inline-flex h-7 items-center gap-1 rounded px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <span className="font-semibold">A</span>
                    <span
                      className="h-1.5 w-3.5 rounded-xs border border-border"
                      style={{ backgroundColor: currentColor }}
                    />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-56 p-3">
                  <p className="mb-2 text-xs font-medium">Text color</p>
                  <div className="grid grid-cols-6 gap-1.5">
                    {TEXT_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Set color ${hex}`}
                        onClick={() => editor.chain().focus().setColor(hex).run()}
                        className="h-6 w-6 rounded border border-border transition-transform hover:scale-110"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border pt-2">
                    <input
                      type="color"
                      aria-label="Custom text color"
                      value={currentColor}
                      onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
                      className="h-7 w-12 cursor-pointer rounded border border-border bg-transparent p-0.5"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => editor.chain().focus().unsetColor().run()}
                    >
                      Reset
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>

              {/* Highlight Color Popover */}
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Text highlight"
                    title="Text highlight"
                    className={cn(
                      'inline-flex h-7 w-7 items-center justify-center rounded text-xs transition-colors',
                      editor.isActive('highlight')
                        ? 'bg-foreground text-background'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                    )}
                  >
                    <Highlighter className="h-3.5 w-3.5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-48 p-3">
                  <p className="mb-2 text-xs font-medium">Highlight color</p>
                  <div className="grid grid-cols-6 gap-1.5">
                    {HIGHLIGHT_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        title={c.label}
                        aria-label={`Highlight ${c.label}`}
                        onClick={() =>
                          editor.chain().focus().toggleHighlight({ color: c.value }).run()
                        }
                        className="h-6 w-6 rounded border border-border transition-transform hover:scale-110"
                        style={{ backgroundColor: c.value }}
                      />
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="mt-2 w-full"
                    onClick={() => editor.chain().focus().unsetHighlight().run()}
                  >
                    No highlight
                  </Button>
                </PopoverContent>
              </Popover>

              {/* Change Case */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Change case"
                    title="Change case"
                    className="inline-flex h-7 w-7 items-center justify-center rounded text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <CaseSensitive className="h-3.5 w-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>Change Case</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => handleCaseTransform('sentence')}>
                    Sentence case
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleCaseTransform('lower')}>
                    lowercase
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleCaseTransform('upper')}>
                    UPPERCASE
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleCaseTransform('title')}>
                    Title Case
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Separator orientation="vertical" className="mx-1 h-5" />

              <RibbonBtn
                label="Align left"
                active={editor.isActive({ textAlign: 'left' })}
                onClick={() => editor.chain().focus().setTextAlign('left').run()}
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Align center"
                active={editor.isActive({ textAlign: 'center' })}
                onClick={() => editor.chain().focus().setTextAlign('center').run()}
              >
                <AlignCenter className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Align right"
                active={editor.isActive({ textAlign: 'right' })}
                onClick={() => editor.chain().focus().setTextAlign('right').run()}
              >
                <AlignRight className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Justify"
                active={editor.isActive({ textAlign: 'justify' })}
                onClick={() => editor.chain().focus().setTextAlign('justify').run()}
              >
                <AlignJustify className="h-3.5 w-3.5" />
              </RibbonBtn>

              {/* Line Spacing */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Line spacing"
                    title="Line spacing"
                    className="inline-flex h-7 items-center gap-1 rounded px-1.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <span>Spacing</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>Line Spacing</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {LINE_SPACINGS.map((ls) => (
                    <DropdownMenuItem
                      key={ls.value}
                      onClick={() => editor.commands.setParagraphLineHeight(ls.value)}
                    >
                      {ls.label}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => editor.commands.setParagraphLineHeight(null)}>
                    Reset spacing
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Separator orientation="vertical" className="mx-1 h-5" />

              <RibbonBtn
                label="Bullet list"
                active={editor.isActive('bulletList')}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
              >
                <List className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Numbered list"
                active={editor.isActive('orderedList')}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
              >
                <ListOrdered className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Checklist"
                active={editor.isActive('taskList')}
                onClick={() => editor.chain().focus().toggleTaskList().run()}
              >
                <CheckSquare className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Decrease indent (Shift+Tab)"
                onClick={() => editor.commands.decreaseIndent()}
              >
                <IndentDecrease className="h-3.5 w-3.5" />
              </RibbonBtn>
              <RibbonBtn
                label="Increase indent (Tab)"
                onClick={() => editor.commands.increaseIndent()}
              >
                <IndentIncrease className="h-3.5 w-3.5" />
              </RibbonBtn>
            </div>
          </TabsContent>

          {/* INSERT TAB */}
          <TabsContent value="insert" className="pt-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Interactive Table Grid Picker */}
              <Popover open={tablePopoverOpen} onOpenChange={setTablePopoverOpen}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="xs" className="h-7 text-xs">
                    <TableIcon className="mr-1 h-3.5 w-3.5" />
                    Table
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-52 p-3">
                  <p className="mb-2 text-xs font-medium">
                    Insert {tableHover.r} × {tableHover.c} Table
                  </p>
                  <div className="grid grid-cols-8 gap-1">
                    {Array.from({ length: 64 }).map((_, idx) => {
                      const r = Math.floor(idx / 8) + 1
                      const c = (idx % 8) + 1
                      const highlighted = r <= tableHover.r && c <= tableHover.c
                      return (
                        <button
                          key={idx}
                          type="button"
                          aria-label={`Insert ${r} by ${c} table`}
                          onMouseEnter={() => setTableHover({ r, c })}
                          onClick={() => {
                            editor
                              .chain()
                              .focus()
                              .insertTable({ rows: r, cols: c, withHeaderRow: true })
                              .run()
                            setTablePopoverOpen(false)
                          }}
                          className={cn(
                            'h-4 w-4 rounded-[2px] border transition-colors',
                            highlighted
                              ? 'border-foreground bg-foreground/80'
                              : 'border-border bg-background',
                          )}
                        />
                      )
                    })}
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

              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={() => {
                  setLinkUrl(editor.getAttributes('link').href ?? '')
                  setLinkDialogOpen(true)
                }}
              >
                <Link2 className="mr-1 h-3.5 w-3.5" />
                Link
              </Button>

              <Separator orientation="vertical" className="mx-0.5 h-5" />

              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={() => editor.commands.insertPageBreak()}
              >
                <SeparatorHorizontal className="mr-1 h-3.5 w-3.5" />
                Page Break
              </Button>

              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={() => editor.chain().focus().setHorizontalRule().run()}
              >
                <Minus className="mr-1 h-3.5 w-3.5" />
                Divider
              </Button>

              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
              >
                <Quote className="mr-1 h-3.5 w-3.5" />
                Quote
              </Button>

              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              >
                <FileCode2 className="mr-1 h-3.5 w-3.5" />
                Code Block
              </Button>

              <Separator orientation="vertical" className="mx-0.5 h-5" />

              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={openHeaderFooterDialog}
              >
                <PanelTop className="mr-1 h-3.5 w-3.5" />
                Header &amp; Footer
              </Button>

              <Popover>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="xs" className="h-7 text-xs">
                    <Sparkles className="mr-1 h-3.5 w-3.5" />
                    Symbols
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-60 p-3">
                  <p className="mb-2 text-xs font-medium">Insert Symbol</p>
                  <div className="grid grid-cols-6 gap-1">
                    {SYMBOLS.map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => editor.chain().focus().insertContent(sym).run()}
                        className="flex h-8 items-center justify-center rounded border border-border text-sm hover:bg-accent"
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>

              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .insertContent(
                      new Intl.DateTimeFormat(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(new Date()),
                    )
                    .run()
                }
              >
                <CalendarClock className="mr-1 h-3.5 w-3.5" />
                Date &amp; Time
              </Button>
            </div>

            {editor.isActive('table') && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1 border-t border-border/70 pt-1.5">
                <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Table tools:
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => editor.chain().focus().addRowBefore().run()}
                >
                  <Plus className="mr-1 h-3 w-3" />
                  Row above
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => editor.chain().focus().addRowAfter().run()}
                >
                  <Rows2 className="mr-1 h-3 w-3" />
                  Row below
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => editor.chain().focus().deleteRow().run()}
                >
                  Del row
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => editor.chain().focus().addColumnBefore().run()}
                >
                  <Plus className="mr-1 h-3 w-3" />
                  Col left
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => editor.chain().focus().addColumnAfter().run()}
                >
                  <Columns2 className="mr-1 h-3 w-3" />
                  Col right
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => editor.chain().focus().deleteColumn().run()}
                >
                  Del col
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  disabled={!editor.can().mergeCells()}
                  onClick={() => editor.chain().focus().mergeCells().run()}
                >
                  <Merge className="mr-1 h-3 w-3" />
                  Merge
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  disabled={!editor.can().splitCell()}
                  onClick={() => editor.chain().focus().splitCell().run()}
                >
                  <Split className="mr-1 h-3 w-3" />
                  Split
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => editor.chain().focus().toggleHeaderRow().run()}
                >
                  <Heading className="mr-1 h-3 w-3" />
                  Header row
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteTableConfirmOpen(true)}
                >
                  <Trash2 className="mr-1 h-3 w-3" />
                  Delete table
                </Button>
              </div>
            )}
          </TabsContent>

          {/* LAYOUT TAB */}
          <TabsContent value="layout" className="pt-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Size</span>
                <Select
                  value={pageSetup.size}
                  onValueChange={(val) => onUpdatePageSetup({ size: val as DocPageSize })}
                >
                  <SelectTrigger size="sm" className="h-7 w-[95px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="letter">Letter</SelectItem>
                    <SelectItem value="a4">A4</SelectItem>
                    <SelectItem value="legal">Legal</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Orientation</span>
                <Select
                  value={pageSetup.orientation}
                  onValueChange={(val) =>
                    onUpdatePageSetup({ orientation: val as DocOrientation })
                  }
                >
                  <SelectTrigger size="sm" className="h-7 w-[105px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="portrait">Portrait</SelectItem>
                    <SelectItem value="landscape">Landscape</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Margins</span>
                <Select
                  value={pageSetup.margins}
                  onValueChange={(val) => onUpdatePageSetup({ margins: val as DocMargins })}
                >
                  <SelectTrigger size="sm" className="h-7 w-[95px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="narrow">Narrow</SelectItem>
                    <SelectItem value="wide">Wide</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Popover>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="xs" className="h-7 text-xs">
                    <Palette className="mr-1 h-3.5 w-3.5" />
                    Page Color
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-48 p-3">
                  <p className="mb-2 text-xs font-medium">Page Color</p>
                  <div className="space-y-1">
                    {PAGE_COLORS.map((c) => (
                      <button
                        key={c.label}
                        type="button"
                        onClick={() => onUpdatePageSetup({ pageColor: c.value })}
                        className={cn(
                          'flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs hover:bg-accent',
                          pageSetup.pageColor === c.value && 'bg-accent font-medium',
                        )}
                      >
                        <span
                          className="h-4 w-4 rounded border border-border"
                          style={{ backgroundColor: c.value || 'var(--card)' }}
                        />
                        {c.label}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>

              <Separator orientation="vertical" className="h-5" />

              <div className="flex items-center gap-1.5">
                <ZoomIn className="h-3.5 w-3.5 text-muted-foreground" />
                <Select
                  value={String(zoom)}
                  onValueChange={(val) => onZoomChange(Number(val))}
                >
                  <SelectTrigger size="sm" className="h-7 w-[80px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="75">75%</SelectItem>
                    <SelectItem value="90">90%</SelectItem>
                    <SelectItem value="100">100%</SelectItem>
                    <SelectItem value="125">125%</SelectItem>
                    <SelectItem value="150">150%</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="button"
                variant={showRuler ? 'default' : 'outline'}
                size="xs"
                className="h-7 text-xs"
                onClick={onToggleRuler}
              >
                <Ruler className="mr-1 h-3.5 w-3.5" />
                Ruler
              </Button>

              <Button
                type="button"
                variant={showOutline ? 'default' : 'outline'}
                size="xs"
                className="h-7 text-xs"
                onClick={onToggleOutline}
              >
                <ListTree className="mr-1 h-3.5 w-3.5" />
                Outline
              </Button>
            </div>
          </TabsContent>

          {/* REVIEW TAB */}
          <TabsContent value="review" className="pt-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant={findOpen ? 'default' : 'outline'}
                size="xs"
                className="h-7 text-xs"
                onClick={onToggleFind}
              >
                <Search className="mr-1 h-3.5 w-3.5" />
                Find &amp; Replace
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={onOpenStats}
              >
                <FileText className="mr-1 h-3.5 w-3.5" />
                Word Count &amp; Stats
              </Button>
            </div>
          </TabsContent>

          {/* FILE & EXPORT TAB */}
          <TabsContent value="file" className="pt-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                ref={docImportInputRef}
                type="file"
                accept=".txt,.md,.html,.htm"
                onChange={handleDocImport}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={() => docImportInputRef.current?.click()}
              >
                <FileUp className="mr-1 h-3.5 w-3.5" />
                Import Text/HTML
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={onExportPdf}
              >
                <Printer className="mr-1 h-3.5 w-3.5" />
                Print / PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={onExportWordDoc}
              >
                <FileDown className="mr-1 h-3.5 w-3.5" />
                Export .doc (Word)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={onExportHtml}
              >
                Export .html
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 text-xs"
                onClick={onExportText}
              >
                Export .txt
              </Button>
              <Separator orientation="vertical" className="mx-0.5 h-5" />
              <Button
                type="button"
                variant="destructive"
                size="xs"
                className="h-7 text-xs"
                onClick={() => setClearConfirmOpen(true)}
              >
                <Trash2 className="mr-1 h-3.5 w-3.5" />
                Clear Document
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Link Dialog */}
      <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Insert Hyperlink</DialogTitle>
            <DialogDescription>Enter a destination URL for the selected text.</DialogDescription>
          </DialogHeader>
          <input
            type="url"
            autoFocus
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <DialogFooter>
            {editor.isActive('link') && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  editor.chain().focus().unsetLink().run()
                  setLinkDialogOpen(false)
                }}
              >
                Remove Link
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => setLinkDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                const trimmed = linkUrl.trim()
                if (trimmed) {
                  editor.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run()
                } else {
                  editor.chain().focus().unsetLink().run()
                }
                setLinkDialogOpen(false)
              }}
            >
              Apply Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Dialog */}
      <Dialog open={imageDialogOpen} onOpenChange={setImageDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Insert Image</DialogTitle>
            <DialogDescription>Paste an image URL or upload an image from your device.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <input
              type="url"
              autoFocus
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/photo.png"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="flex items-center justify-between rounded-lg border border-dashed border-border p-3">
              <span className="text-xs text-muted-foreground">Or upload a local image (max 2 MB)</span>
              <input
                ref={imageFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageFileUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => imageFileInputRef.current?.click()}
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
                  editor.chain().focus().setImage({ src: imageUrl.trim() }).run()
                  toast.success('Image inserted')
                }
                setImageDialogOpen(false)
              }}
            >
              Insert
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Header & Footer Dialog */}
      <Dialog open={headerFooterOpen} onOpenChange={setHeaderFooterOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Header &amp; Footer</DialogTitle>
            <DialogDescription>
              Customize running header and footer text displayed on the page and in exports.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="doc-header-text" className="text-xs font-medium">
                Header text
              </label>
              <input
                id="doc-header-text"
                type="text"
                value={headerDraft}
                onChange={(e) => setHeaderDraft(e.target.value)}
                placeholder="e.g. Confidential — Q4 Report"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="doc-footer-text" className="text-xs font-medium">
                Footer text
              </label>
              <input
                id="doc-footer-text"
                type="text"
                value={footerDraft}
                onChange={(e) => setFooterDraft(e.target.value)}
                placeholder="e.g. swainOffice Document"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={pageNumbersDraft}
                onChange={(e) => setPageNumbersDraft(e.target.checked)}
                className="rounded border-border"
              />
              Show page indicator in footer
            </label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setHeaderFooterOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                onUpdatePageSetup({
                  headerText: headerDraft,
                  footerText: footerDraft,
                  showPageNumbers: pageNumbersDraft,
                })
                setHeaderFooterOpen(false)
                toast.success('Header & footer updated')
              }}
            >
              Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTableConfirmOpen}
        onOpenChange={setDeleteTableConfirmOpen}
        title="Delete table?"
        description="This removes the selected table and all its cells from the document."
        confirmLabel="Delete table"
        variant="destructive"
        onConfirm={() => {
          editor.chain().focus().deleteTable().run()
          setDeleteTableConfirmOpen(false)
          toast.success('Table deleted')
        }}
      />

      <ConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="Clear entire document?"
        description="This replaces all content in the editor with a blank paragraph. Save afterwards to persist."
        confirmLabel="Clear document"
        variant="destructive"
        onConfirm={() => {
          onClearDocument()
          setClearConfirmOpen(false)
        }}
      />
    </>
  )
}
