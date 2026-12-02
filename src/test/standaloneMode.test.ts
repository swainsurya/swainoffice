import { beforeEach, describe, expect, it } from 'vitest'
import { loadLocalStandaloneFile, saveLocalStandaloneFile } from '@/features/files/localFileService'

describe('Standalone no-auth local file storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('returns default metadata when no local file exists', () => {
    const doc = loadLocalStandaloneFile('doc')
    expect(doc.title).toBe('Untitled Document')
    expect(doc.rawContent).toBeNull()

    const sheet = loadLocalStandaloneFile('sheet')
    expect(sheet.title).toBe('Untitled Spreadsheet')

    const slides = loadLocalStandaloneFile('slides')
    expect(slides.title).toBe('Untitled Presentation')
  })

  it('persists and loads content locally without authentication', () => {
    saveLocalStandaloneFile('doc', '{"version":2}', 'Offline Notes')
    const loaded = loadLocalStandaloneFile('doc')
    expect(loaded.title).toBe('Offline Notes')
    expect(loaded.rawContent).toBe('{"version":2}')
  })
})
