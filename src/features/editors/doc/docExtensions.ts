import { Extension, mergeAttributes, Node, type Editor, type JSONContent } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

export type DocPageSize = 'letter' | 'a4' | 'legal'
export type DocOrientation = 'portrait' | 'landscape'
export type DocMargins = 'normal' | 'narrow' | 'wide'

export interface DocPageSetup {
  size: DocPageSize
  orientation: DocOrientation
  margins: DocMargins
  pageColor: string
  headerText: string
  footerText: string
  showPageNumbers: boolean
}

export const DEFAULT_DOC_PAGE_SETUP: DocPageSetup = {
  size: 'letter',
  orientation: 'portrait',
  margins: 'normal',
  pageColor: '',
  headerText: '',
  footerText: '',
  showPageNumbers: false,
}

interface SerializedDocV2 {
  version: 2
  content: JSONContent
  pageSetup?: Partial<DocPageSetup>
}

export interface ParsedDocPayload {
  content: JSONContent | string
  pageSetup: DocPageSetup
}

function isSerializedDocV2(value: unknown): value is SerializedDocV2 {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return record.version === 2 && Boolean(record.content) && typeof record.content === 'object'
}

export function parseDocContent(rawContent: string | null): ParsedDocPayload {
  if (!rawContent) {
    return {
      content: '<h1>Untitled Document</h1><p>Start writing...</p>',
      pageSetup: { ...DEFAULT_DOC_PAGE_SETUP },
    }
  }
  try {
    const parsed: unknown = JSON.parse(rawContent)
    if (isSerializedDocV2(parsed)) {
      return {
        content: parsed.content,
        pageSetup: {
          ...DEFAULT_DOC_PAGE_SETUP,
          ...(parsed.pageSetup ?? {}),
        },
      }
    }
    return {
      content: parsed as JSONContent,
      pageSetup: { ...DEFAULT_DOC_PAGE_SETUP },
    }
  } catch {
    return {
      content: rawContent,
      pageSetup: { ...DEFAULT_DOC_PAGE_SETUP },
    }
  }
}

export function serializeDocContent(content: JSONContent, pageSetup: DocPageSetup): string {
  const payload: SerializedDocV2 = {
    version: 2,
    content,
    pageSetup,
  }
  return JSON.stringify(payload)
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    docParagraphFormat: {
      increaseIndent: () => ReturnType
      decreaseIndent: () => ReturnType
      setParagraphLineHeight: (lineHeight: string | null) => ReturnType
    }
    pageBreak: {
      insertPageBreak: () => ReturnType
    }
  }
}

const MAX_INDENT = 6

/**
 * Adds MS Word-style paragraph indentation and paragraph-level line spacing.
 */
export const ParagraphFormat = Extension.create({
  name: 'docParagraphFormat',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => {
              const attr = element.getAttribute('data-indent')
              if (attr) return Math.max(0, Math.min(MAX_INDENT, Number(attr) || 0))
              const ml = element.style.marginLeft
              if (ml && ml.endsWith('rem')) {
                return Math.max(0, Math.min(MAX_INDENT, Math.round(parseFloat(ml) / 2)))
              }
              return 0
            },
            renderHTML: (attributes) => {
              const indent = Number(attributes.indent) || 0
              if (indent <= 0) return {}
              return {
                'data-indent': String(indent),
                style: `margin-left: ${indent * 2}rem`,
              }
            },
          },
          paragraphLineHeight: {
            default: null,
            parseHTML: (element) => element.style.lineHeight || null,
            renderHTML: (attributes) => {
              if (!attributes.paragraphLineHeight) return {}
              return { style: `line-height: ${attributes.paragraphLineHeight}` }
            },
          },
        },
      },
    ]
  },

  addCommands() {
    const adjustIndent =
      (delta: number) =>
      ({ state, tr, dispatch }: { state: Editor['state']; tr: Editor['state']['tr']; dispatch?: (tr: Editor['state']['tr']) => void }) => {
        const { from, to } = state.selection
        let changed = false
        state.doc.nodesBetween(from, to, (node, pos) => {
          if (node.type.name === 'paragraph' || node.type.name === 'heading') {
            const current = Number(node.attrs.indent) || 0
            const next = Math.max(0, Math.min(MAX_INDENT, current + delta))
            if (next !== current) {
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next })
              changed = true
            }
          }
        })
        if (changed && dispatch) dispatch(tr)
        return changed
      }

    return {
      increaseIndent: () => (props) => {
        if (props.editor.isActive('bulletList') || props.editor.isActive('orderedList')) {
          return props.commands.sinkListItem('listItem')
        }
        if (props.editor.isActive('taskList')) {
          return props.commands.sinkListItem('taskItem')
        }
        return adjustIndent(1)(props)
      },
      decreaseIndent: () => (props) => {
        if (props.editor.isActive('bulletList') || props.editor.isActive('orderedList')) {
          return props.commands.liftListItem('listItem')
        }
        if (props.editor.isActive('taskList')) {
          return props.commands.liftListItem('taskItem')
        }
        return adjustIndent(-1)(props)
      },
      setParagraphLineHeight:
        (lineHeight) =>
        ({ state, tr, dispatch }) => {
          const { from, to } = state.selection
          let changed = false
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              tr.setNodeMarkup(pos, undefined, {
                ...node.attrs,
                paragraphLineHeight: lineHeight,
              })
              changed = true
            }
          })
          if (changed && dispatch) dispatch(tr)
          return changed
        },
    }
  },

  addKeyboardShortcuts() {
    return {
      Tab: () => {
        if (this.editor.isActive('table')) return false
        return this.editor.commands.increaseIndent()
      },
      'Shift-Tab': () => {
        if (this.editor.isActive('table')) return false
        return this.editor.commands.decreaseIndent()
      },
    }
  },
})

/**
 * Visual and printable MS Word Page Break node.
 */
export const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,

  parseHTML() {
    return [{ tag: 'div[data-page-break="true"]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-page-break': 'true',
        class: 'doc-page-break',
        contenteditable: 'false',
      }),
      ['span', {}, 'Page Break'],
    ]
  },

  addCommands() {
    return {
      insertPageBreak:
        () =>
        ({ chain }) =>
          chain().insertContent({ type: this.name }).run(),
    }
  },
})

export interface SearchMatch {
  from: number
  to: number
}

export interface SearchPluginState {
  term: string
  caseSensitive: boolean
  activeIndex: number
}

export const searchPluginKey = new PluginKey<SearchPluginState>('docSearch')

export function findMatchesInDoc(
  doc: Editor['state']['doc'],
  term: string,
  caseSensitive: boolean,
): SearchMatch[] {
  if (!term) return []
  const needle = caseSensitive ? term : term.toLowerCase()
  const matches: SearchMatch[] = []

  doc.descendants((node, pos) => {
    if (!node.isTextblock) return
    const charPositions: number[] = []
    let blockText = ''

    node.descendants((child, childPos) => {
      if (child.isText && child.text) {
        const basePos = pos + 1 + childPos
        for (let i = 0; i < child.text.length; i++) {
          charPositions.push(basePos + i)
        }
        blockText += child.text
      } else if (child.isLeaf && !child.isText) {
        charPositions.push(pos + 1 + childPos)
        blockText += '\ufffc'
      }
    })

    const haystack = caseSensitive ? blockText : blockText.toLowerCase()
    let idx = haystack.indexOf(needle)
    while (idx !== -1) {
      const endIdx = idx + needle.length - 1
      if (idx < charPositions.length && endIdx < charPositions.length) {
        matches.push({
          from: charPositions[idx],
          to: charPositions[endIdx] + 1,
        })
      }
      idx = haystack.indexOf(needle, idx + Math.max(1, needle.length))
    }
    return false
  })

  return matches
}

export const SearchHighlightExtension = Extension.create({
  name: 'docSearchHighlight',
  addProseMirrorPlugins() {
    return [
      new Plugin<SearchPluginState>({
        key: searchPluginKey,
        state: {
          init: () => ({ term: '', caseSensitive: false, activeIndex: 0 }),
          apply(tr, prev) {
            const meta = tr.getMeta(searchPluginKey) as Partial<SearchPluginState> | undefined
            if (meta) {
              return { ...prev, ...meta }
            }
            return prev
          },
        },
        props: {
          decorations(state) {
            const pluginState = searchPluginKey.getState(state)
            if (!pluginState || !pluginState.term) return DecorationSet.empty
            const matches = findMatchesInDoc(
              state.doc,
              pluginState.term,
              pluginState.caseSensitive,
            )
            if (matches.length === 0) return DecorationSet.empty
            const clampedIdx =
              ((pluginState.activeIndex % matches.length) + matches.length) % matches.length
            const decos = matches.map((m, i) =>
              Decoration.inline(m.from, m.to, {
                class: i === clampedIdx ? 'doc-search-match-active' : 'doc-search-match',
              }),
            )
            return DecorationSet.create(state.doc, decos)
          },
        },
      }),
    ]
  },
})

export type CaseTransformMode = 'sentence' | 'lower' | 'upper' | 'title'

export function transformCaseString(text: string, mode: CaseTransformMode): string {
  switch (mode) {
    case 'upper':
      return text.toUpperCase()
    case 'lower':
      return text.toLowerCase()
    case 'title':
      return text.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase())
    case 'sentence':
      return text
        .toLowerCase()
        .replace(/(^\s*\w|[.!?]\s+\w)/g, (ch) => ch.toUpperCase())
  }
}

export function changeSelectionCase(editor: Editor, mode: CaseTransformMode): boolean {
  const { from, to, empty } = editor.state.selection
  if (empty) return false
  const selectedText = editor.state.doc.textBetween(from, to, '\n')
  if (!selectedText) return false
  const converted = transformCaseString(selectedText, mode)
  editor.chain().focus().insertContentAt({ from, to }, converted).run()
  return true
}

export function buildWordCompatibleHtml(title: string, bodyHtml: string, pageSetup: DocPageSetup): string {
  const safeTitle = title.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c] ?? c))
  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${safeTitle}</title>
<style>
  @page { size: ${pageSetup.size} ${pageSetup.orientation}; }
  body { font-family: Arial, sans-serif; line-height: 1.6; color: #111; max-width: 780px; margin: 2rem auto; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #d4d4d4; padding: 6px 10px; }
  blockquote { border-left: 3px solid #999; margin: 1rem 0; padding-left: 1rem; color: #555; }
  .doc-page-break { page-break-after: always; break-after: page; }
</style>
</head>
<body>
${pageSetup.headerText ? `<header style="font-size:12px;color:#666;border-bottom:1px solid #ddd;padding-bottom:4px;margin-bottom:16px;">${pageSetup.headerText}</header>` : ''}
${bodyHtml}
${pageSetup.footerText ? `<footer style="font-size:12px;color:#666;border-top:1px solid #ddd;padding-top:4px;margin-top:24px;">${pageSetup.footerText}</footer>` : ''}
</body>
</html>`
}
