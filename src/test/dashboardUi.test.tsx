import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MotionConfig } from 'motion/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import type { OfficeFile } from '@/features/files/fileService'
import { useAuthStore } from '@/stores/authStore'

const mockFiles: OfficeFile[] = [
  {
    id: 'f1',
    ownerId: 'u1',
    type: 'doc',
    title: 'Project Brief',
    createdAt: null,
    updatedAt: null,
    trashed: false,
  },
  {
    id: 'f2',
    ownerId: 'u1',
    type: 'sheet',
    title: 'Q4 Budget',
    createdAt: null,
    updatedAt: null,
    trashed: false,
  },
  {
    id: 'f3',
    ownerId: 'u1',
    type: 'slides',
    title: 'Launch Deck',
    createdAt: null,
    updatedAt: null,
    trashed: false,
  },
]

vi.mock('@/features/files/fileService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/files/fileService')>()
  return {
    ...actual,
    subscribeUserFiles: (_uid: string, onData: (files: OfficeFile[]) => void) => {
      onData(mockFiles)
      return () => {}
    },
  }
})

describe('SaaS DashboardPage UI', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: {
        uid: 'u1',
        email: 'alex@gmail.com',
        displayName: 'Alex Morgan',
        photoURL: null,
        emailVerified: true,
        providerIds: ['google.com'],
      },
      loading: false,
      initialized: true,
      error: null,
    })
  })

  it('renders greeting, suite usage breakdown, and filters by file type', async () => {
    render(
      <MotionConfig reducedMotion="always">
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </MotionConfig>,
    )

    expect(screen.getByText(/Alex/)).toBeInTheDocument()
    expect(screen.getByText('3 active')).toBeInTheDocument()
    expect(screen.getByText('Project Brief')).toBeInTheDocument()
    expect(screen.getByText('Q4 Budget')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Docs' }))
    expect(screen.getByText('Project Brief')).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByText('Q4 Budget')).not.toBeInTheDocument()
    })
  })

  it('opens Quick Command palette with Ctrl+K and toggles Grid/List layout', async () => {
    render(
      <MotionConfig reducedMotion="always">
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </MotionConfig>,
    )

    const listBtn = screen.getByRole('button', { name: 'List view' })
    fireEvent.click(listBtn)
    expect(listBtn).toHaveAttribute('aria-pressed', 'true')

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Type a file name...')).toBeInTheDocument()
  })
})
