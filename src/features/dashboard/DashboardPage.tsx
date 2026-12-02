import {
  ArrowUpDown,
  Clock,
  Command,
  Copy,
  FileText,
  FolderOpen,
  LayoutGrid,
  List as ListIcon,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Presentation,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Table2,
  Trash2,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { BrandLogo } from '@/components/shared/BrandLogo'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ThemeToggle } from '@/components/shared/ThemeToggle'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { logout } from '@/features/auth/authService'
import {
  createFile,
  deleteFilePermanently,
  duplicateFile,
  listUserFiles,
  renameFile,
  setFileTrashed,
  subscribeUserFiles,
  type OfficeFile,
} from '@/features/files/fileService'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import type { FileType } from '@/stores/editorStore'

type DashboardView = 'all' | 'recent' | 'trash'
type TypeFilter = 'all' | FileType
type SortBy = 'updated' | 'title' | 'type'
type LayoutMode = 'grid' | 'list'

const typeMeta: Record<
  FileType,
  {
    label: string
    plural: string
    route: string
    icon: typeof FileText
    badgeClass: string
    accentBar: string
  }
> = {
  doc: {
    label: 'Doc',
    plural: 'Docs',
    route: '/doc',
    icon: FileText,
    badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    accentBar: 'bg-blue-500',
  },
  sheet: {
    label: 'Sheet',
    plural: 'Sheets',
    route: '/sheet',
    icon: Table2,
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    accentBar: 'bg-emerald-500',
  },
  slides: {
    label: 'Slides',
    plural: 'Slides',
    route: '/slides',
    icon: Presentation,
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    accentBar: 'bg-amber-500',
  },
}

function formatDate(file: OfficeFile): string {
  const ts = file.updatedAt ?? file.createdAt
  if (!ts) return 'Just now'
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(ts.toDate())
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardPage() {
  const navigate = useNavigate()
  const prefersReducedMotion = useReducedMotion()
  const user = useAuthStore((s) => s.user)

  const [files, setFiles] = useState<OfficeFile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<DashboardView>('all')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [sortBy, setSortBy] = useState<SortBy>('updated')
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('grid')
  const [search, setSearch] = useState('')
  const [creatingType, setCreatingType] = useState<FileType | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<OfficeFile | null>(null)
  const [emptyTrashOpen, setEmptyTrashOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [commandQuery, setCommandQuery] = useState('')
  const [referenceNow] = useState(() => Date.now())

  const searchInputRef = useRef<HTMLInputElement>(null)

  const fetchFiles = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      const list = await listUserFiles(user.uid)
      setFiles(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your files.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (!user) return
    const unsubscribe = subscribeUserFiles(
      user.uid,
      (list) => {
        setFiles(list)
        setLoading(false)
        setError(null)
      },
      (err) => {
        setError(err.message || 'Could not load your files.')
        setLoading(false)
      },
    )
    return () => unsubscribe()
  }, [user])

  // Global Ctrl+K / Cmd+K command palette shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandQuery('')
        setCommandOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleCreate = async (type: FileType) => {
    if (!user) return
    setCreatingType(type)
    setError(null)
    try {
      const id = await createFile(user.uid, type)
      toast.success(`Created new ${typeMeta[type].label.toLowerCase()}`)
      navigate(`${typeMeta[type].route}/${id}`)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create file.'
      setError(message)
      toast.error(message)
      setCreatingType(null)
    }
  }

  const startRename = (file: OfficeFile) => {
    setRenamingId(file.id)
    setRenameValue(file.title)
  }

  const commitRename = async (fileId: string) => {
    const trimmed = renameValue.trim()
    setRenamingId(null)
    if (!trimmed) return
    setBusyId(fileId)
    try {
      await renameFile(fileId, trimmed)
      setFiles((prev) => prev.map((f) => (f.id === fileId ? { ...f, title: trimmed } : f)))
      toast.success(`Renamed to "${trimmed}"`)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Rename failed.'
      setError(message)
      toast.error(message)
    } finally {
      setBusyId(null)
    }
  }

  const handleDuplicate = async (file: OfficeFile) => {
    if (!user) return
    setBusyId(file.id)
    try {
      await duplicateFile(user.uid, file)
      await fetchFiles()
      toast.success(`Duplicated "${file.title}"`)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Duplicate failed.'
      setError(message)
      toast.error(message)
    } finally {
      setBusyId(null)
    }
  }

  const handleTrashToggle = async (file: OfficeFile, trashed: boolean) => {
    setBusyId(file.id)
    try {
      await setFileTrashed(file.id, trashed)
      setFiles((prev) => prev.map((f) => (f.id === file.id ? { ...f, trashed } : f)))
      if (trashed) {
        toast.success(`Moved "${file.title}" to trash`, {
          action: {
            label: 'Undo',
            onClick: () => void handleTrashToggle(file, false),
          },
        })
      } else {
        toast.success(`Restored "${file.title}"`)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Action failed.'
      setError(message)
      toast.error(message)
    } finally {
      setBusyId(null)
    }
  }

  const handlePermanentDelete = async (file: OfficeFile) => {
    setBusyId(file.id)
    setDeleteTarget(null)
    try {
      await deleteFilePermanently(file.id)
      setFiles((prev) => prev.filter((f) => f.id !== file.id))
      toast.success(`Permanently deleted "${file.title}"`)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Delete failed.'
      setError(message)
      toast.error(message)
    } finally {
      setBusyId(null)
    }
  }

  const handleEmptyTrash = async () => {
    const trashedFiles = files.filter((f) => f.trashed)
    setEmptyTrashOpen(false)
    if (trashedFiles.length === 0) return
    try {
      await Promise.all(trashedFiles.map((f) => deleteFilePermanently(f.id)))
      setFiles((prev) => prev.filter((f) => !f.trashed))
      toast.success('Trash emptied')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not empty trash.'
      setError(message)
      toast.error(message)
    }
  }

  const handleSignOut = async () => {
    await logout()
    toast.success('Signed out')
    navigate('/login', { replace: true })
  }

  const stats = useMemo(() => {
    const active = files.filter((f) => !f.trashed)
    const trashedCount = files.length - active.length
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000
    const recentCount = active.filter((f) => {
      const updatedMs = f.updatedAt?.toMillis() ?? referenceNow
      return referenceNow - updatedMs <= sevenDaysMs
    }).length
    const docsCount = active.filter((f) => f.type === 'doc').length
    const sheetsCount = active.filter((f) => f.type === 'sheet').length
    const slidesCount = active.filter((f) => f.type === 'slides').length
    return {
      activeCount: active.length,
      recentCount,
      trashedCount,
      docsCount,
      sheetsCount,
      slidesCount,
    }
  }, [files, referenceNow])

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase()
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000

    const matching = files.filter((f) => {
      if (view === 'trash' && !f.trashed) return false
      if (view !== 'trash' && f.trashed) return false
      if (view === 'recent') {
        const updatedMs = f.updatedAt?.toMillis() ?? referenceNow
        if (referenceNow - updatedMs > sevenDaysMs) return false
      }
      if (typeFilter !== 'all' && f.type !== typeFilter) return false
      if (q && !f.title.toLowerCase().includes(q)) return false
      return true
    })

    return [...matching].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title)
      if (sortBy === 'type') return a.type.localeCompare(b.type)
      return (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0)
    })
  }, [files, search, view, typeFilter, sortBy, referenceNow])

  const commandResults = useMemo(() => {
    const q = commandQuery.trim().toLowerCase()
    return files
      .filter((f) => !f.trashed && (!q || f.title.toLowerCase().includes(q)))
      .slice(0, 6)
  }, [files, commandQuery])

  const navItems: { id: DashboardView; label: string; icon: typeof FolderOpen; count: number }[] = [
    { id: 'all', label: 'All files', icon: FolderOpen, count: stats.activeCount },
    { id: 'recent', label: 'Recent', icon: Clock, count: stats.recentCount },
    { id: 'trash', label: 'Trash', icon: Trash2, count: stats.trashedCount },
  ]

  const firstName =
    user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'there'
  const userInitial = firstName.charAt(0).toUpperCase()

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sticky SaaS Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BrandLogo />
            </Link>
            <span className="hidden rounded-full border border-border bg-muted/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-flex">
              Workspace
            </span>
          </div>

          <div className="relative hidden max-w-md flex-1 sm:block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search files..."
              aria-label="Search files"
              className="h-8 w-full rounded-lg border border-border bg-muted/30 pl-8 pr-16 text-xs text-foreground placeholder:text-muted-foreground transition-colors focus:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <button
              type="button"
              onClick={() => {
                setCommandQuery('')
                setCommandOpen(true)
              }}
              title="Open Quick Command (Ctrl+K)"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-0.5 rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground"
            >
              <Command className="h-2.5 w-2.5" />K
            </button>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="icon" className="h-8 w-8" title="Settings">
              <Link to="/settings" aria-label="Profile and settings">
                <Settings className="h-4 w-4" />
              </Link>
            </Button>
            <Link
              to="/settings"
              title={user?.email ?? 'Account'}
              className="hidden h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-border bg-muted font-mono text-xs font-semibold text-foreground sm:inline-flex"
            >
              {user?.photoURL ? (
                <img src={user.photoURL} alt={firstName} className="h-full w-full object-cover" />
              ) : (
                userInitial
              )}
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-8 md:grid-cols-[224px_1fr]">
        {/* Animated Sidebar */}
        <aside className="flex flex-col justify-between space-y-6">
          <div className="space-y-6">
            <div className="space-y-1.5">
              <p className="px-2.5 pb-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Create New
              </p>
              {(['doc', 'sheet', 'slides'] as FileType[]).map((type) => {
                const meta = typeMeta[type]
                const Icon = meta.icon
                const isCreating = creatingType === type
                return (
                  <motion.div
                    key={type}
                    whileHover={prefersReducedMotion ? undefined : { x: 2 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                  >
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={creatingType !== null}
                      onClick={() => handleCreate(type)}
                      className="h-8 w-full justify-start text-xs font-normal"
                    >
                      {isCreating ? (
                        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Plus className="mr-2 h-3.5 w-3.5" />
                      )}
                      <Icon className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                      New {meta.label}
                    </Button>
                  </motion.div>
                )
              })}
            </div>

            <nav aria-label="Workspace views" className="space-y-1">
              <p className="px-2.5 pb-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Views
              </p>
              {navItems.map((item) => {
                const Icon = item.icon
                const active = view === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setView(item.id)}
                    className={cn(
                      'relative flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active
                        ? 'text-foreground'
                        : 'text-muted-foreground hover:bg-accent/40 hover:text-foreground',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="dashboard-nav-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-md bg-accent"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </span>
                    <span className="relative z-10 rounded-full bg-background/80 px-1.5 py-0.2 font-mono text-[10px] text-muted-foreground">
                      {item.count}
                    </span>
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Workspace Breakdown Card */}
          <div className="hidden rounded-xl border border-border bg-card p-3.5 md:block">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">Suite Usage</span>
              <span className="font-mono text-[11px] text-muted-foreground">
                {stats.activeCount} active
              </span>
            </div>
            <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-muted">
              {stats.activeCount > 0 && (
                <>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(stats.docsCount / stats.activeCount) * 100}%` }}
                    transition={{ duration: 0.45 }}
                    className="h-full bg-blue-500"
                  />
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(stats.sheetsCount / stats.activeCount) * 100}%` }}
                    transition={{ duration: 0.45, delay: 0.05 }}
                    className="h-full bg-emerald-500"
                  />
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(stats.slidesCount / stats.activeCount) * 100}%` }}
                    transition={{ duration: 0.45, delay: 0.1 }}
                    className="h-full bg-amber-500"
                  />
                </>
              )}
            </div>
            <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-muted-foreground">
              <span>{stats.docsCount} Docs</span>
              <span>{stats.sheetsCount} Sheets</span>
              <span>{stats.slidesCount} Slides</span>
            </div>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <main className="min-w-0 space-y-6">
          {/* SaaS Greeting & Quick Launch Templates */}
          {view !== 'trash' && (
            <motion.section
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="relative overflow-hidden rounded-2xl border border-border bg-card p-6"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-foreground/[0.04] blur-2xl"
              />
              <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    <Sparkles className="h-3 w-3 text-foreground" />
                    Cloud Workspace
                  </span>
                  <h1 className="mt-1 text-2xl font-semibold tracking-tight">
                    {getGreeting()}, {firstName}
                  </h1>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Jump back into a file or launch a fresh Word doc, spreadsheet, or presentation.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCommandQuery('')
                    setCommandOpen(true)
                  }}
                  className="h-8 self-start text-xs sm:self-auto"
                >
                  <Command className="mr-1.5 h-3.5 w-3.5" />
                  Quick Command
                </Button>
              </div>

              <div className="relative mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {(['doc', 'sheet', 'slides'] as FileType[]).map((type) => {
                  const meta = typeMeta[type]
                  const Icon = meta.icon
                  const isCreating = creatingType === type
                  return (
                    <motion.button
                      key={type}
                      type="button"
                      disabled={creatingType !== null}
                      whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                      onClick={() => handleCreate(type)}
                      className="group flex items-center justify-between rounded-xl border border-border bg-background/80 p-3.5 text-left transition-colors hover:border-foreground/35 hover:bg-background disabled:opacity-50"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'flex h-9 w-9 items-center justify-center rounded-lg border',
                            meta.badgeClass,
                          )}
                        >
                          {isCreating ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Icon className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-foreground">New {meta.label}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {type === 'doc'
                              ? 'Word ribbon & PDF'
                              : type === 'sheet'
                                ? 'Formulas & CSV'
                                : 'Layouts & Present'}
                          </p>
                        </div>
                      </div>
                      <Plus className="h-4 w-4 text-muted-foreground transition-transform group-hover:rotate-90 group-hover:text-foreground" />
                    </motion.button>
                  )
                })}
              </div>
            </motion.section>
          )}

          {/* Header & Filter Bar */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-semibold tracking-tight">
                {view === 'all' ? 'All files' : view === 'recent' ? 'Recent files' : 'Trash'}
              </h2>
              <span className="rounded-full border border-border bg-muted/40 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                {filteredFiles.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Type Filter Pills */}
              <div className="inline-flex rounded-lg border border-border bg-muted/30 p-0.5">
                {(['all', 'doc', 'sheet', 'slides'] as TypeFilter[]).map((tf) => {
                  const active = typeFilter === tf
                  return (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => setTypeFilter(tf)}
                      className={cn(
                        'relative rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                        active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="dashboard-type-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-md border border-border bg-background shadow-xs"
                        />
                      )}
                      <span className="relative z-10">
                        {tf === 'all' ? 'All' : typeMeta[tf].plural}
                      </span>
                    </button>
                  )
                })}
              </div>

              <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
                <SelectTrigger size="sm" className="h-8 w-[125px] text-xs" aria-label="Sort files">
                  <ArrowUpDown className="mr-1 h-3 w-3 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="updated">Last modified</SelectItem>
                  <SelectItem value="title">Name (A–Z)</SelectItem>
                  <SelectItem value="type">File type</SelectItem>
                </SelectContent>
              </Select>

              <div className="inline-flex rounded-lg border border-border bg-muted/30 p-0.5">
                <button
                  type="button"
                  onClick={() => setLayoutMode('grid')}
                  aria-label="Grid view"
                  aria-pressed={layoutMode === 'grid'}
                  className={cn(
                    'rounded-md p-1.5 transition-colors',
                    layoutMode === 'grid'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode('list')}
                  aria-label="List view"
                  aria-pressed={layoutMode === 'list'}
                  className={cn(
                    'rounded-md p-1.5 transition-colors',
                    layoutMode === 'list'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <ListIcon className="h-3.5 w-3.5" />
                </button>
              </div>

              {view === 'trash' && filteredFiles.length > 0 && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setEmptyTrashOpen(true)}
                  className="h-8 text-xs"
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Empty trash
                </Button>
              )}
            </div>
          </div>

          {/* Mobile Search */}
          <div className="relative sm:hidden">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search files..."
              aria-label="Search files"
              className="h-8 w-full rounded-md border border-border bg-muted/30 pl-8 pr-3 text-xs"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center justify-between rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive"
            >
              <span>{error}</span>
              <Button type="button" variant="outline" size="sm" onClick={fetchFiles}>
                Retry
              </Button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-32 animate-pulse rounded-xl border border-border bg-muted/30"
                />
              ))}
            </div>
          ) : filteredFiles.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center"
            >
              <p className="text-sm font-medium text-foreground">
                {search
                  ? 'No matching files'
                  : view === 'trash'
                    ? 'Trash is empty'
                    : 'No files yet'}
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                {search
                  ? 'Try adjusting your search or filter.'
                  : view === 'trash'
                    ? 'Files you move to trash will appear here.'
                    : 'Create a document, spreadsheet, or presentation to get started.'}
              </p>
            </motion.div>
          ) : (
            <motion.div
              layout
              className={cn(
                layoutMode === 'grid'
                  ? 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'
                  : 'flex flex-col gap-2',
              )}
            >
              <AnimatePresence mode="popLayout">
                {filteredFiles.map((file, idx) => {
                  const meta = typeMeta[file.type]
                  const Icon = meta.icon
                  const isBusy = busyId === file.id
                  const isRenaming = renamingId === file.id

                  return (
                    <motion.article
                      layout
                      key={file.id}
                      initial={
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.2, delay: Math.min(idx * 0.025, 0.2) }}
                      whileHover={
                        prefersReducedMotion || layoutMode === 'list' ? undefined : { y: -3 }
                      }
                      className={cn(
                        'group relative overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/30 hover:shadow-sm',
                        layoutMode === 'grid'
                          ? 'flex flex-col justify-between p-4'
                          : 'flex items-center justify-between gap-4 px-4 py-3',
                      )}
                    >
                      {layoutMode === 'grid' && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            'absolute inset-x-0 top-0 h-0.5 opacity-60 transition-opacity group-hover:opacity-100',
                            meta.accentBar,
                          )}
                        />
                      )}

                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <div
                          className={cn(
                            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                            meta.badgeClass,
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          {isRenaming ? (
                            <input
                              type="text"
                              autoFocus
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              onBlur={() => void commitRename(file.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void commitRename(file.id)
                                if (e.key === 'Escape') setRenamingId(null)
                              }}
                              className="h-7 w-full rounded border border-ring bg-background px-2 text-sm font-medium focus:outline-none"
                            />
                          ) : (
                            <Link
                              to={`${meta.route}/${file.id}`}
                              className="block truncate text-sm font-medium text-foreground hover:underline"
                            >
                              {file.title}
                            </Link>
                          )}
                          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                            {meta.label} · {formatDate(file)}
                          </p>
                        </div>
                      </div>

                      <div
                        className={cn(
                          'flex items-center justify-end gap-1',
                          layoutMode === 'grid'
                            ? 'mt-4 border-t border-border/60 pt-2.5'
                            : 'shrink-0',
                        )}
                      >
                        {view === 'trash' ? (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleTrashToggle(file, false)}
                              className="h-7 px-2 text-xs"
                            >
                              <RotateCcw className="mr-1 h-3 w-3" />
                              Restore
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => setDeleteTarget(file)}
                              className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                            >
                              <Trash2 className="mr-1 h-3 w-3" />
                              Delete
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={isBusy}
                              onClick={() => startRename(file)}
                              title="Rename"
                              aria-label={`Rename ${file.title}`}
                              className="h-7 w-7"
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={isBusy}
                              onClick={() => handleDuplicate(file)}
                              title="Duplicate"
                              aria-label={`Duplicate ${file.title}`}
                              className="h-7 w-7"
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={isBusy}
                              onClick={() => handleTrashToggle(file, true)}
                              title="Move to trash"
                              aria-label={`Move ${file.title} to trash`}
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    </motion.article>
                  )
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </main>
      </div>

      {/* Quick Command Palette (Ctrl+K) */}
      <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
        <DialogContent className="p-0 sm:max-w-lg">
          <DialogHeader className="border-b border-border px-4 py-3">
            <DialogTitle className="text-sm">Quick Command</DialogTitle>
            <DialogDescription className="text-xs">
              Jump to a file or create a new document, spreadsheet, or presentation.
            </DialogDescription>
          </DialogHeader>
          <div className="p-3 space-y-3">
            <input
              type="search"
              autoFocus
              value={commandQuery}
              onChange={(e) => setCommandQuery(e.target.value)}
              placeholder="Type a file name..."
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="grid grid-cols-3 gap-2">
              {(['doc', 'sheet', 'slides'] as FileType[]).map((type) => {
                const meta = typeMeta[type]
                const Icon = meta.icon
                return (
                  <Button
                    key={type}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCommandOpen(false)
                      void handleCreate(type)
                    }}
                    className="justify-start text-xs"
                  >
                    <Icon className="mr-1.5 h-3.5 w-3.5" />
                    New {meta.label}
                  </Button>
                )
              })}
            </div>
            {commandResults.length > 0 && (
              <div className="space-y-1 border-t border-border pt-2">
                <p className="px-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Files
                </p>
                {commandResults.map((file) => {
                  const meta = typeMeta[file.type]
                  const Icon = meta.icon
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => {
                        setCommandOpen(false)
                        navigate(`${meta.route}/${file.id}`)
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs hover:bg-accent"
                    >
                      <span className="flex items-center gap-2 truncate font-medium text-foreground">
                        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="truncate">{file.title}</span>
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {meta.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title={`Permanently delete "${deleteTarget?.title ?? 'file'}"?`}
        description="This will permanently remove the file and all of its stored content. This action cannot be undone."
        confirmLabel="Delete permanently"
        variant="destructive"
        onConfirm={() => {
          if (deleteTarget) return handlePermanentDelete(deleteTarget)
        }}
      />

      <ConfirmDialog
        open={emptyTrashOpen}
        onOpenChange={setEmptyTrashOpen}
        title="Empty trash?"
        description="All files currently in Trash will be permanently deleted. This action cannot be undone."
        confirmLabel="Empty trash"
        variant="destructive"
        onConfirm={handleEmptyTrash}
      />
    </div>
  )
}
