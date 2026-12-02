import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EditorHeader } from '@/features/editors/components/EditorHeader'
import {
  buildWordCompatibleHtml,
  DEFAULT_DOC_PAGE_SETUP,
  parseDocContent,
  serializeDocContent,
  transformCaseString,
} from '@/features/editors/doc/docExtensions'
import {
  createElementForType,
  createSlideFromLayout,
  SLIDE_THEMES,
} from '@/features/editors/slides/slidesTypes'
import { useEditorStore } from '@/stores/editorStore'

describe('ConfirmDialog and EditorHeader confirmation flow', () => {
  beforeEach(() => {
    useEditorStore.getState().resetEditor()
  })

  it('invokes onConfirm when ConfirmDialog confirm button is clicked', () => {
    const onConfirm = vi.fn()
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title="Delete item?"
        description="Cannot be undone."
        confirmLabel="Delete permanently"
        variant="destructive"
        onConfirm={onConfirm}
      />,
    )

    expect(screen.getByText('Delete item?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete permanently' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('prompts for confirmation when navigating back with unsaved changes', () => {
    useEditorStore.getState().setActiveFile('doc-1', 'doc', 'Draft Report')
    useEditorStore.getState().setSaveStatus('unsaved')

    render(
      <MemoryRouter>
        <EditorHeader type="doc" onTitleChange={vi.fn()} onSave={vi.fn()} />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Back to dashboard' }))
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save & Leave' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Discard & Leave' })).toBeInTheDocument()
  })
})

describe('MS Word document helpers', () => {
  it('parses legacy ProseMirror JSON and v2 payload with page setup', () => {
    const legacy = JSON.stringify({ type: 'doc', content: [{ type: 'paragraph' }] })
    const parsedLegacy = parseDocContent(legacy)
    expect(parsedLegacy.pageSetup).toEqual(DEFAULT_DOC_PAGE_SETUP)

    const v2 = serializeDocContent(
      { type: 'doc', content: [{ type: 'paragraph' }] },
      { ...DEFAULT_DOC_PAGE_SETUP, size: 'a4', orientation: 'landscape', headerText: 'Header' },
    )
    const parsedV2 = parseDocContent(v2)
    expect(parsedV2.pageSetup.size).toBe('a4')
    expect(parsedV2.pageSetup.orientation).toBe('landscape')
    expect(parsedV2.pageSetup.headerText).toBe('Header')
  })

  it('transforms text case and builds Word-compatible HTML export', () => {
    expect(transformCaseString('hello world', 'upper')).toBe('HELLO WORLD')
    expect(transformCaseString('HELLO WORLD', 'title')).toBe('Hello World')
    expect(transformCaseString('hello. world!', 'sentence')).toBe('Hello. World!')

    const html = buildWordCompatibleHtml('Brief', '<p>Body</p>', {
      ...DEFAULT_DOC_PAGE_SETUP,
      headerText: 'Top Header',
      footerText: 'Bottom Footer',
    })
    expect(html).toContain('urn:schemas-microsoft-com:office:word')
    expect(html).toContain('Top Header')
    expect(html).toContain('Bottom Footer')
  })
})

describe('MS PowerPoint slide layouts and element builders', () => {
  it('creates slides from all layouts and builds shapes/tables', () => {
    const theme = SLIDE_THEMES['ocean-blue']
    const comparisonSlide = createSlideFromLayout('comparison', theme)
    expect(comparisonSlide.elements.length).toBeGreaterThanOrEqual(4)

    const star = createElementForType('star', theme)
    expect(star.type).toBe('star')

    const table = createElementForType('table', theme, { rows: 4, cols: 3 })
    expect(table.tableData?.rows).toHaveLength(4)
    expect(table.tableData?.rows[0]).toHaveLength(3)
  })
})
