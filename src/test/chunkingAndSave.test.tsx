import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EditorHeader } from '@/features/editors/components/EditorHeader'
import { parseCsv, serializeCsv } from '@/features/editors/sheet/csvUtils'
import { useManualSave } from '@/hooks/useManualSave'
import { getUtf8ByteLength, reassembleChunks, splitIntoChunks } from '@/lib/chunking'
import { useEditorStore } from '@/stores/editorStore'

describe('Firestore content chunking', () => {
  it('keeps small payloads in a single chunk', () => {
    const chunks = splitIntoChunks('hello world', 100)
    expect(chunks).toEqual(['hello world'])
  })

  it('splits large payloads into UTF-8 byte-bounded chunks without corrupting multibyte chars', () => {
    const input = '🚀'.repeat(30) // 4 bytes each = 120 bytes
    const chunks = splitIntoChunks(input, 20)
    expect(chunks.length).toBeGreaterThan(1)
    chunks.forEach((chunk) => {
      expect(getUtf8ByteLength(chunk)).toBeLessThanOrEqual(20)
    })
    const restored = reassembleChunks(
      chunks.map((data, index) => ({ index, data })).reverse(),
    )
    expect(restored).toBe(input)
  })
})

describe('useManualSave', () => {
  beforeEach(() => {
    useEditorStore.getState().resetEditor()
  })

  it('marks changes as unsaved without auto-saving and saves only when saveNow is called', async () => {
    const saveFn = vi.fn().mockResolvedValue(undefined)
    let latest = 'initial'
    const { result } = renderHook(() => useManualSave(saveFn, () => latest))

    act(() => {
      latest = 'edited'
      result.current.markDirty()
    })

    expect(useEditorStore.getState().saveStatus).toBe('unsaved')
    expect(saveFn).not.toHaveBeenCalled()

    await act(async () => {
      await result.current.saveNow()
    })

    expect(saveFn).toHaveBeenCalledTimes(1)
    expect(saveFn).toHaveBeenCalledWith('edited')
    expect(useEditorStore.getState().saveStatus).toBe('saved')
  })

  it('triggers save on Ctrl+S shortcut', async () => {
    const saveFn = vi.fn().mockResolvedValue(undefined)
    renderHook(() => useManualSave(saveFn, () => 'shortcut-payload'))

    await act(async () => {
      fireEvent.keyDown(window, { key: 's', ctrlKey: true })
    })

    expect(saveFn).toHaveBeenCalledTimes(1)
    expect(saveFn).toHaveBeenCalledWith('shortcut-payload')
    expect(useEditorStore.getState().saveStatus).toBe('saved')
  })

  it('skips saving when getPayload returns null', async () => {
    const saveFn = vi.fn().mockResolvedValue(undefined)
    const { result } = renderHook(() => useManualSave(saveFn, () => null))

    await act(async () => {
      await result.current.saveNow()
    })

    expect(saveFn).not.toHaveBeenCalled()
    expect(useEditorStore.getState().saveStatus).toBe('idle')
  })

  it('sets error status when save fails', async () => {
    const saveFn = vi.fn().mockRejectedValue(new Error('Network offline'))
    const { result } = renderHook(() => useManualSave(saveFn, () => 'payload'))

    await act(async () => {
      await result.current.saveNow()
    })

    expect(useEditorStore.getState().saveStatus).toBe('error')
    expect(useEditorStore.getState().saveError).toBe('Network offline')
  })
})

describe('EditorHeader manual Save button', () => {
  beforeEach(() => {
    useEditorStore.getState().resetEditor()
  })

  it('shows unsaved status and invokes onSave when Save is clicked', () => {
    useEditorStore.getState().setActiveFile('doc-1', 'doc', 'Notes')
    useEditorStore.getState().setSaveStatus('unsaved')
    const onSave = vi.fn()

    render(
      <MemoryRouter>
        <EditorHeader type="doc" onTitleChange={vi.fn()} onSave={onSave} />
      </MemoryRouter>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('Unsaved')
    fireEvent.click(screen.getByRole('button', { name: /save/i }))
    expect(onSave).toHaveBeenCalledTimes(1)
  })
})

describe('CSV utilities', () => {
  it('parses and serializes quoted CSV cells cleanly', () => {
    const raw = 'Name,Note\r\n"Alice, B.","Line ""1"""'
    const parsed = parseCsv(raw)
    expect(parsed).toEqual([
      ['Name', 'Note'],
      ['Alice, B.', 'Line "1"'],
    ])
    expect(serializeCsv(parsed)).toBe(raw)
  })
})
