import type { FileType } from '@/stores/editorStore'

const STORAGE_PREFIX = 'swainoffice_standalone_'

export interface LocalStandaloneFile {
  title: string
  rawContent: string | null
  updatedAt: number
}

const DEFAULT_LOCAL_TITLES: Record<FileType, string> = {
  doc: 'Untitled Document',
  sheet: 'Untitled Spreadsheet',
  slides: 'Untitled Presentation',
}

export function loadLocalStandaloneFile(type: FileType): LocalStandaloneFile {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${type}`)
    if (!raw) {
      return {
        title: DEFAULT_LOCAL_TITLES[type],
        rawContent: null,
        updatedAt: Date.now(),
      }
    }
    const parsed = JSON.parse(raw) as Partial<LocalStandaloneFile>
    return {
      title: parsed.title || DEFAULT_LOCAL_TITLES[type],
      rawContent: typeof parsed.rawContent === 'string' ? parsed.rawContent : null,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    }
  } catch {
    return {
      title: DEFAULT_LOCAL_TITLES[type],
      rawContent: null,
      updatedAt: Date.now(),
    }
  }
}

export function saveLocalStandaloneFile(
  type: FileType,
  rawContent: string,
  title?: string,
): void {
  const existing = loadLocalStandaloneFile(type)
  const payload: LocalStandaloneFile = {
    title: title !== undefined ? title.trim() || DEFAULT_LOCAL_TITLES[type] : existing.title,
    rawContent,
    updatedAt: Date.now(),
  }
  window.localStorage.setItem(`${STORAGE_PREFIX}${type}`, JSON.stringify(payload))
}
