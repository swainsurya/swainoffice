import { create } from 'zustand'

export type SaveStatus = 'idle' | 'unsaved' | 'saving' | 'saved' | 'error'
export type FileType = 'doc' | 'sheet' | 'slides'

interface EditorState {
  activeFileId: string | null
  activeFileType: FileType | null
  title: string
  saveStatus: SaveStatus
  lastSavedAt: number | null
  saveError: string | null
  setActiveFile: (id: string | null, type: FileType | null, title?: string) => void
  setTitle: (title: string) => void
  setSaveStatus: (status: SaveStatus, error?: string | null) => void
  resetEditor: () => void
}

export const useEditorStore = create<EditorState>((set) => ({
  activeFileId: null,
  activeFileType: null,
  title: 'Untitled',
  saveStatus: 'idle',
  lastSavedAt: null,
  saveError: null,
  setActiveFile: (activeFileId, activeFileType, title = 'Untitled') =>
    set({ activeFileId, activeFileType, title, saveStatus: 'idle', saveError: null }),
  setTitle: (title) => set({ title }),
  setSaveStatus: (saveStatus, saveError = null) =>
    set({
      saveStatus,
      saveError,
      ...(saveStatus === 'saved' ? { lastSavedAt: Date.now() } : {}),
    }),
  resetEditor: () =>
    set({
      activeFileId: null,
      activeFileType: null,
      title: 'Untitled',
      saveStatus: 'idle',
      lastSavedAt: null,
      saveError: null,
    }),
}))
