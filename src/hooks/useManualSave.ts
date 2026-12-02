import { useCallback, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { useEditorStore } from '@/stores/editorStore'

const SAVE_TIMEOUT_MS = 12_000

/**
 * Tracks dirty edits without auto-saving and exposes an explicit save trigger
 * along with a Ctrl/Cmd+S shortcut and unsaved-changes leave protection.
 */
export function useManualSave<T>(
  saveFn: (payload: T) => Promise<void>,
  getPayload: () => T | null,
) {
  const saveStatus = useEditorStore((s) => s.saveStatus)
  const setSaveStatus = useEditorStore((s) => s.setSaveStatus)

  const saveFnRef = useRef(saveFn)
  const getPayloadRef = useRef(getPayload)
  const isSavingRef = useRef(false)
  const dirtyWhileSavingRef = useRef(false)

  useEffect(() => {
    saveFnRef.current = saveFn
  }, [saveFn])

  useEffect(() => {
    getPayloadRef.current = getPayload
  }, [getPayload])

  const markDirty = useCallback(() => {
    if (isSavingRef.current) {
      dirtyWhileSavingRef.current = true
      return
    }
    setSaveStatus('unsaved')
  }, [setSaveStatus])

  const saveNow = useCallback(async (): Promise<boolean> => {
    if (isSavingRef.current) return false
    const payload = getPayloadRef.current()
    if (payload === null) return false

    isSavingRef.current = true
    dirtyWhileSavingRef.current = false
    setSaveStatus('saving')

    let timeoutId: ReturnType<typeof setTimeout> | null = null
    try {
      await Promise.race([
        saveFnRef.current(payload),
        new Promise<never>((_, reject) => {
          timeoutId = setTimeout(() => {
            reject(
              new Error(
                'Save timed out. Check that Cloud Firestore is enabled and rules are published.',
              ),
            )
          }, SAVE_TIMEOUT_MS)
        }),
      ])
      setSaveStatus(dirtyWhileSavingRef.current ? 'unsaved' : 'saved')
      toast.success('Changes saved')
      return true
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save'
      setSaveStatus('error', message)
      toast.error(message)
      return false
    } finally {
      if (timeoutId !== null) {
        clearTimeout(timeoutId)
      }
      isSavingRef.current = false
      dirtyWhileSavingRef.current = false
    }
  }, [setSaveStatus])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void saveNow()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [saveNow])

  useEffect(() => {
    if (saveStatus !== 'unsaved' && saveStatus !== 'saving') return
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [saveStatus])

  return { markDirty, saveNow }
}
