export type SlideThemeId =
  | 'minimal-light'
  | 'obsidian-dark'
  | 'slate'
  | 'warm-paper'
  | 'ocean-blue'
  | 'forest-sage'
  | 'sunset-coral'
  | 'royal-purple'

export interface SlideTheme {
  id: SlideThemeId
  name: string
  background: string
  foreground: string
  muted: string
  accent: string
}

export const SLIDE_THEMES: Record<SlideThemeId, SlideTheme> = {
  'minimal-light': {
    id: 'minimal-light',
    name: 'Minimal Light',
    background: '#ffffff',
    foreground: '#0a0a0a',
    muted: '#525252',
    accent: '#171717',
  },
  'obsidian-dark': {
    id: 'obsidian-dark',
    name: 'Obsidian Dark',
    background: '#0a0a0a',
    foreground: '#fafafa',
    muted: '#a3a3a3',
    accent: '#ffffff',
  },
  slate: {
    id: 'slate',
    name: 'Slate',
    background: '#0f172a',
    foreground: '#f8fafc',
    muted: '#94a3b8',
    accent: '#38bdf8',
  },
  'warm-paper': {
    id: 'warm-paper',
    name: 'Warm Paper',
    background: '#faf8f5',
    foreground: '#1c1917',
    muted: '#57534e',
    accent: '#b45309',
  },
  'ocean-blue': {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    background: '#eff6ff',
    foreground: '#0f172a',
    muted: '#475569',
    accent: '#1d4ed8',
  },
  'forest-sage': {
    id: 'forest-sage',
    name: 'Forest Sage',
    background: '#f0fdf4',
    foreground: '#052e16',
    muted: '#3f6212',
    accent: '#15803d',
  },
  'sunset-coral': {
    id: 'sunset-coral',
    name: 'Sunset Coral',
    background: '#fff7ed',
    foreground: '#431407',
    muted: '#9a3412',
    accent: '#ea580c',
  },
  'royal-purple': {
    id: 'royal-purple',
    name: 'Royal Purple',
    background: '#1e1b4b',
    foreground: '#f5f3ff',
    muted: '#c4b5fd',
    accent: '#a78bfa',
  },
}

export type SlideElementType =
  | 'text'
  | 'rect'
  | 'round-rect'
  | 'circle'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'arrow'
  | 'line'
  | 'image'
  | 'table'

export type SlideLayoutId =
  | 'title'
  | 'title-content'
  | 'section'
  | 'two-column'
  | 'comparison'
  | 'blank'

export type SlideTransition = 'none' | 'fade' | 'slide' | 'zoom'
export type ElementAnimation = 'none' | 'fade' | 'slide-up' | 'zoom'

export interface SlideTableData {
  rows: string[][]
  headerBg?: string
  borderColor?: string
  textColor?: string
}

export interface SlideElement {
  id: string
  type: SlideElementType
  x: number
  y: number
  width: number
  height: number
  text?: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: 'normal' | 'bold'
  fontStyle?: 'normal' | 'italic'
  textDecoration?: 'none' | 'underline'
  align?: 'left' | 'center' | 'right'
  lineHeight?: number
  backgroundColor?: string
  fill?: string
  stroke?: string
  strokeWidth?: number
  opacity?: number
  cornerRadius?: number
  rotation?: number
  animation?: ElementAnimation
  src?: string
  tableData?: SlideTableData
}

export interface Slide {
  id: string
  layout?: SlideLayoutId
  background?: string
  transition?: SlideTransition
  notes?: string
  elements: SlideElement[]
}

export interface PresentationData {
  theme: SlideThemeId
  slides: Slide[]
}

export const CANVAS_WIDTH = 960
export const CANVAS_HEIGHT = 540

export const SLIDE_LAYOUTS: { id: SlideLayoutId; label: string }[] = [
  { id: 'title', label: 'Title Slide' },
  { id: 'title-content', label: 'Title & Content' },
  { id: 'section', label: 'Section Header' },
  { id: 'two-column', label: 'Two Content' },
  { id: 'comparison', label: 'Comparison' },
  { id: 'blank', label: 'Blank' },
]

let uidCounter = 0
export function nextSlideUid(prefix: string): string {
  uidCounter += 1
  return `${prefix}-${Date.now()}-${uidCounter}`
}

export function createSlideFromLayout(layout: SlideLayoutId, theme: SlideTheme): Slide {
  const id = nextSlideUid('slide')
  switch (layout) {
    case 'title':
      return {
        id,
        layout,
        transition: 'none',
        notes: '',
        elements: [
          {
            id: nextSlideUid('el'),
            type: 'text',
            x: 80,
            y: 170,
            width: 800,
            height: 76,
            text: 'Presentation Title',
            fontSize: 48,
            fontWeight: 'bold',
            align: 'center',
            fill: theme.foreground,
          },
          {
            id: nextSlideUid('el'),
            type: 'text',
            x: 160,
            y: 265,
            width: 640,
            height: 44,
            text: 'Click to add subtitle',
            fontSize: 22,
            align: 'center',
            fill: theme.muted,
          },
        ],
      }
    case 'title-content':
      return {
        id,
        layout,
        transition: 'none',
        notes: '',
        elements: [
          {
            id: nextSlideUid('el'),
            type: 'text',
            x: 64,
            y: 48,
            width: 832,
            height: 56,
            text: 'Slide Title',
            fontSize: 36,
            fontWeight: 'bold',
            fill: theme.foreground,
          },
          {
            id: nextSlideUid('el'),
            type: 'line',
            x: 64,
            y: 112,
            width: 832,
            height: 4,
            stroke: theme.accent,
            strokeWidth: 2,
          },
          {
            id: nextSlideUid('el'),
            type: 'text',
            x: 64,
            y: 140,
            width: 832,
            height: 320,
            text: '• Key point one\n• Key point two\n• Key point three',
            fontSize: 24,
            lineHeight: 1.5,
            fill: theme.foreground,
          },
        ],
      }
    case 'section':
      return {
        id,
        layout,
        transition: 'none',
        notes: '',
        elements: [
          {
            id: nextSlideUid('el'),
            type: 'rect',
            x: 80,
            y: 220,
            width: 72,
            height: 8,
            fill: theme.accent,
          },
          {
            id: nextSlideUid('el'),
            type: 'text',
            x: 80,
            y: 244,
            width: 800,
            height: 70,
            text: 'Section Header',
            fontSize: 44,
            fontWeight: 'bold',
            fill: theme.foreground,
          },
          {
            id: nextSlideUid('el'),
            type: 'text',
            x: 80,
            y: 320,
            width: 700,
            height: 40,
            text: 'Section overview or context',
            fontSize: 20,
            fill: theme.muted,
          },
        ],
      }
    case 'two-column':
      return {
        id,
        layout,
        transition: 'none',
        notes: '',
        elements: [
          {
            id: nextSlideUid('el'),
            type: 'text',
            x: 64,
            y: 48,
            width: 832,
            height: 54,
            text: 'Two Column Slide',
            fontSize: 34,
            fontWeight: 'bold',
            fill: theme.foreground,
          },
          {
            id: nextSlideUid('el'),
            type: 'text',
            x: 64,
            y: 132,
            width: 396,
            height: 330,
            text: 'Left Column\n\n• Point A\n• Point B',
            fontSize: 22,
            lineHeight: 1.45,
            fill: theme.foreground,
          },
          {
            id: nextSlideUid('el'),
            type: 'text',
            x: 500,
            y: 132,
            width: 396,
            height: 330,
            text: 'Right Column\n\n• Point C\n• Point D',
            fontSize: 22,
            lineHeight: 1.45,
            fill: theme.foreground,
          },
        ],
      }
    case 'comparison':
      return {
        id,
        layout,
        transition: 'none',
        notes: '',
        elements: [
          {
            id: nextSlideUid('el'),
            type: 'text',
            x: 64,
            y: 44,
            width: 832,
            height: 54,
            text: 'Comparison',
            fontSize: 34,
            fontWeight: 'bold',
            fill: theme.foreground,
          },
          {
            id: nextSlideUid('el'),
            type: 'round-rect',
            x: 64,
            y: 120,
            width: 400,
            height: 360,
            fill: 'transparent',
            stroke: theme.muted,
            strokeWidth: 2,
            cornerRadius: 14,
          },
          {
            id: nextSlideUid('el'),
            type: 'round-rect',
            x: 496,
            y: 120,
            width: 400,
            height: 360,
            fill: 'transparent',
            stroke: theme.accent,
            strokeWidth: 2,
            cornerRadius: 14,
          },
          {
            id: nextSlideUid('el'),
            type: 'text',
            x: 88,
            y: 144,
            width: 352,
            height: 300,
            text: 'Option A\n\n• Pros\n• Trade-offs',
            fontSize: 22,
            lineHeight: 1.45,
            fill: theme.foreground,
          },
          {
            id: nextSlideUid('el'),
            type: 'text',
            x: 520,
            y: 144,
            width: 352,
            height: 300,
            text: 'Option B\n\n• Pros\n• Trade-offs',
            fontSize: 22,
            lineHeight: 1.45,
            fill: theme.foreground,
          },
        ],
      }
    case 'blank':
      return {
        id,
        layout,
        transition: 'none',
        notes: '',
        elements: [],
      }
  }
}

export function createElementForType(
  type: SlideElementType,
  theme: SlideTheme,
  options?: { src?: string; rows?: number; cols?: number },
): SlideElement {
  const id = nextSlideUid('el')
  switch (type) {
    case 'text':
      return {
        id,
        type: 'text',
        x: 120,
        y: 160,
        width: 400,
        height: 60,
        text: 'Double-click to edit text',
        fontSize: 28,
        fill: theme.foreground,
        align: 'left',
        lineHeight: 1.3,
      }
    case 'rect':
      return {
        id,
        type: 'rect',
        x: 220,
        y: 160,
        width: 200,
        height: 120,
        fill: theme.accent,
        cornerRadius: 4,
      }
    case 'round-rect':
      return {
        id,
        type: 'round-rect',
        x: 220,
        y: 160,
        width: 200,
        height: 120,
        fill: theme.accent,
        cornerRadius: 24,
      }
    case 'circle':
      return {
        id,
        type: 'circle',
        x: 360,
        y: 240,
        width: 140,
        height: 140,
        fill: theme.muted,
      }
    case 'triangle':
      return {
        id,
        type: 'triangle',
        x: 240,
        y: 150,
        width: 160,
        height: 140,
        fill: theme.accent,
      }
    case 'diamond':
      return {
        id,
        type: 'diamond',
        x: 260,
        y: 160,
        width: 160,
        height: 160,
        fill: theme.accent,
      }
    case 'star':
      return {
        id,
        type: 'star',
        x: 260,
        y: 160,
        width: 150,
        height: 150,
        fill: theme.accent,
      }
    case 'arrow':
      return {
        id,
        type: 'arrow',
        x: 200,
        y: 220,
        width: 220,
        height: 40,
        fill: theme.accent,
        stroke: theme.accent,
        strokeWidth: 6,
      }
    case 'line':
      return {
        id,
        type: 'line',
        x: 180,
        y: 250,
        width: 260,
        height: 20,
        stroke: theme.foreground,
        strokeWidth: 4,
      }
    case 'image':
      return {
        id,
        type: 'image',
        x: 180,
        y: 110,
        width: 360,
        height: 240,
        src: options?.src,
      }
    case 'table': {
      const r = Math.max(2, Math.min(8, options?.rows ?? 3))
      const c = Math.max(2, Math.min(6, options?.cols ?? 3))
      const rows = Array.from({ length: r }, (_, rIdx) =>
        Array.from({ length: c }, (_, cIdx) =>
          rIdx === 0 ? `Header ${cIdx + 1}` : `Cell ${rIdx},${cIdx + 1}`,
        ),
      )
      return {
        id,
        type: 'table',
        x: 160,
        y: 130,
        width: 540,
        height: r * 52,
        tableData: {
          rows,
          headerBg: theme.accent,
          borderColor: theme.muted,
          textColor: theme.foreground,
        },
      }
    }
  }
}

export function createDefaultPresentation(): PresentationData {
  return {
    theme: 'minimal-light',
    slides: [
      {
        id: 'slide-1',
        layout: 'title',
        transition: 'none',
        notes: '',
        elements: [
          {
            id: 'el-title',
            type: 'text',
            x: 80,
            y: 170,
            width: 800,
            height: 76,
            text: 'Untitled Presentation',
            fontSize: 48,
            fontWeight: 'bold',
            align: 'center',
            fill: '#0a0a0a',
          },
          {
            id: 'el-subtitle',
            type: 'text',
            x: 160,
            y: 265,
            width: 640,
            height: 44,
            text: 'Double-click any text to edit, drag, or resize',
            fontSize: 22,
            align: 'center',
            fill: '#525252',
          },
        ],
      },
    ],
  }
}
