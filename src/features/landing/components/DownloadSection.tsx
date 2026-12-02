import {
  CheckCircle2,
  Download,
  FileText,
  Laptop,
  Layers,
  Monitor,
  Presentation,
  Sparkles,
  Table2,
  Terminal,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

type PcPlatform = 'windows' | 'macos' | 'linux'
type ExeOptionId = 'setup' | 'word' | 'excel' | 'ppt' | 'all'

interface ExeAppSpec {
  id: 'word' | 'excel' | 'ppt'
  label: string
  filename: string
  url: string
  description: string
  icon: typeof FileText
  iconClass: string
}

const EXE_APPS: ExeAppSpec[] = [
  {
    id: 'word',
    label: 'Word',
    filename: 'swainOffice-Word.exe',
    url: '/exefiles/swainOffice-Word.exe',
    description: 'Docs & PDF export',
    icon: FileText,
    iconClass: 'text-blue-500',
  },
  {
    id: 'excel',
    label: 'Excel',
    filename: 'swainOffice-Excel.exe',
    url: '/exefiles/swainOffice-Excel.exe',
    description: 'Sheets & formulas',
    icon: Table2,
    iconClass: 'text-emerald-500',
  },
  {
    id: 'ppt',
    label: 'PowerPoint',
    filename: 'swainOffice-PowerPoint.exe',
    url: '/exefiles/swainOffice-PowerPoint.exe',
    description: 'Slides & F5 deck',
    icon: Presentation,
    iconClass: 'text-amber-500',
  },
]

const EXE_CHOICES: {
  id: ExeOptionId
  label: string
  subtitle: string
  icon: typeof FileText
  iconClass: string
  spanFull?: boolean
}[] = [
  {
    id: 'setup',
    label: 'Suite Installer',
    subtitle: 'swainOffice-Setup.exe · Installs Word, Excel & PowerPoint',
    icon: Download,
    iconClass: 'text-blue-500',
    spanFull: true,
  },
  ...EXE_APPS.map((app) => ({
    id: app.id,
    label: app.label,
    subtitle: app.filename,
    icon: app.icon,
    iconClass: app.iconClass,
  })),
  {
    id: 'all',
    label: 'All 3 Apps',
    subtitle: 'Word + Excel + PPT (.exe)',
    icon: Layers,
    iconClass: 'text-foreground',
  },
]

function triggerFileDownload(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const PLATFORMS: {
  id: PcPlatform
  label: string
  icon: typeof Monitor
  requirement: string
  shortcutExt: string
  steps: string[]
}[] = [
  {
    id: 'windows',
    label: 'Windows',
    icon: Monitor,
    requirement: 'Windows 10 / 11 · Chrome or Edge',
    shortcutExt: '.url',
    steps: [
      'Open swainOffice in Microsoft Edge or Google Chrome.',
      'Click the Install (computer/plus) icon in the right side of the address bar, or open Menu → Apps → Install swainOffice.',
      'Pin swainOffice to your Start Menu or Taskbar for instant 1-click launch.',
    ],
  },
  {
    id: 'macos',
    label: 'macOS',
    icon: Laptop,
    requirement: 'macOS Sonoma+ · Safari, Chrome, or Edge',
    shortcutExt: '.webloc',
    steps: [
      'Open swainOffice in Safari (File → Add to Dock...) or Chrome/Edge (Menu → Save and share → Install swainOffice).',
      'Confirm the app name and click Add.',
      'Launch swainOffice directly from your macOS Dock or Spotlight.',
    ],
  },
  {
    id: 'linux',
    label: 'Linux',
    icon: Terminal,
    requirement: 'Ubuntu / Fedora / Arch · Chromium or Chrome',
    shortcutExt: '.desktop',
    steps: [
      'Open swainOffice in Chrome or Chromium.',
      'Click the Install icon in the address bar or Menu → Save and share → Install page as app.',
      'Or download the .desktop launcher below and place it in ~/.local/share/applications/.',
    ],
  },
]

function detectInitialPlatform(): PcPlatform {
  if (typeof navigator === 'undefined') return 'windows'
  const ua = navigator.userAgent.toLowerCase()
  if (ua.includes('mac')) return 'macos'
  if (ua.includes('linux')) return 'linux'
  return 'windows'
}

function buildShortcutFile(platform: PcPlatform, origin: string): { content: string; filename: string } {
  const targetUrl = `${origin}/dashboard`
  if (platform === 'macos') {
    return {
      filename: 'swainOffice.webloc',
      content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>URL</key>
  <string>${targetUrl}</string>
</dict>
</plist>
`,
    }
  }
  if (platform === 'linux') {
    return {
      filename: 'swainOffice.desktop',
      content: `[Desktop Entry]
Name=swainOffice
Comment=Free web-based office suite
Exec=xdg-open ${targetUrl}
Type=Application
Terminal=false
Categories=Office;
`,
    }
  }
  return {
    filename: 'swainOffice.url',
    content: `[InternetShortcut]
URL=${targetUrl}
`,
  }
}

export function DownloadSection() {
  const prefersReducedMotion = useReducedMotion()
  const [platform, setPlatform] = useState<PcPlatform>(detectInitialPlatform)
  const [selectedExe, setSelectedExe] = useState<ExeOptionId>('setup')
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)

  useEffect(() => {
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  }, [])

  const currentPlatform = PLATFORMS.find((p) => p.id === platform) ?? PLATFORMS[0]
  const currentExeChoice = EXE_CHOICES.find((c) => c.id === selectedExe) ?? EXE_CHOICES[0]

  const handleDownloadExe = () => {
    if (selectedExe === 'setup') {
      triggerFileDownload('/exefiles/swainOffice-Setup.exe', 'swainOffice-Setup.exe')
      toast.success('Downloading swainOffice-Setup.exe (Windows Installer)')
      return
    }
    if (selectedExe === 'all') {
      EXE_APPS.forEach((app, index) => {
        window.setTimeout(() => {
          triggerFileDownload(app.url, app.filename)
        }, index * 200)
      })
      toast.success('Downloading Word, Excel, and PowerPoint (.exe)')
      return
    }
    const target = EXE_APPS.find((app) => app.id === selectedExe) ?? EXE_APPS[0]
    triggerFileDownload(target.url, target.filename)
    toast.success(`Downloading ${target.filename} (No sign-in required)`)
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt()
        const choice = await deferredPrompt.userChoice
        if (choice.outcome === 'accepted') {
          toast.success('swainOffice desktop app installed!')
          setDeferredPrompt(null)
          return
        }
      } catch {
        // Fall back to instructions dialog
      }
    }
    setGuideOpen(true)
  }

  const handleDownloadShortcut = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://swainoffice.app'
    const { content, filename } = buildShortcutFile(platform, origin)
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Downloaded ${filename} launcher`)
  }

  return (
    <>
      <section id="download-pc" className="border-b border-border py-24 sm:py-28">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left Copy & Controls */}
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
              whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-6"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1 font-mono text-[11px] text-muted-foreground">
                <Sparkles className="h-3 w-3 text-foreground" />
                Desktop App · 100% Free
              </span>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Download swainOffice for your PC.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                Run swainOffice in its own distraction-free desktop window on Windows, macOS, or
                Linux—lightweight, instant-launch, and always up to date.
              </p>

              {/* OS Switcher */}
              <div
                role="tablist"
                aria-label="PC Operating Systems"
                className="mt-6 inline-flex rounded-lg border border-border bg-muted/40 p-1"
              >
                {PLATFORMS.map((item) => {
                  const Icon = item.icon
                  const active = platform === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPlatform(item.id)}
                      className={cn(
                        'relative inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                        active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="download-os-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-md border border-border bg-background shadow-xs"
                        />
                      )}
                      <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  )
                })}
              </div>

              {platform === 'windows' ? (
                <div className="mt-6 space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-medium text-foreground">
                      What do you want to download? <span className="text-muted-foreground">(Standalone .exe · No sign-in)</span>
                    </p>
                    <div
                      role="radiogroup"
                      aria-label="Choose Windows .exe to download"
                      className="grid grid-cols-2 gap-2"
                    >
                      {EXE_CHOICES.map((choice) => {
                        const Icon = choice.icon
                        const checked = selectedExe === choice.id
                        return (
                          <button
                            key={choice.id}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            onClick={() => setSelectedExe(choice.id)}
                            className={cn(
                              'flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all',
                              choice.spanFull && 'col-span-2',
                              checked
                                ? 'border-foreground bg-muted/60 shadow-xs'
                                : 'border-border bg-background hover:bg-muted/30',
                            )}
                          >
                            <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', choice.iconClass)} aria-hidden="true" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground">{choice.label}</p>
                              <p className="truncate font-mono text-[10px] text-muted-foreground">
                                {choice.subtitle}
                              </p>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      size="lg"
                      onClick={handleDownloadExe}
                      className="h-10 px-5 transition-transform hover:-translate-y-0.5"
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Download {currentExeChoice.label} (.exe)
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => void handleInstallClick()}
                      className="h-10 px-4"
                    >
                      Install web app
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="lg"
                      onClick={handleDownloadShortcut}
                      className="h-10 px-3 text-xs"
                    >
                      {currentPlatform.shortcutExt} shortcut
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    size="lg"
                    onClick={() => void handleInstallClick()}
                    className="h-10 px-5 transition-transform hover:-translate-y-0.5"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Install for {currentPlatform.label}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={handleDownloadShortcut}
                    className="h-10 px-5"
                  >
                    Download {currentPlatform.shortcutExt} shortcut
                  </Button>
                </div>
              )}

              <p className="mt-3 font-mono text-[11px] text-muted-foreground">
                {currentPlatform.requirement}
              </p>

              <ul className="mt-6 grid grid-cols-1 gap-2 text-xs text-muted-foreground sm:grid-cols-2">
                <li className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Standalone window (no browser tabs)
                </li>
                <li className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Pin to Taskbar, Start Menu, or Dock
                </li>
                <li className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Full Docs, Sheets &amp; Slides suite
                </li>
                <li className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Zero installer bloat · Always free
                </li>
              </ul>
            </motion.div>

            {/* Right Desktop App Window Mockup */}
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
              whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
                <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500/75" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500/75" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/75" />
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    swainOffice — {currentPlatform.label} App
                  </span>
                  <span className="rounded bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    Standalone
                  </span>
                </div>

                <div className="space-y-4 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-foreground">Desktop Workspace</p>
                      <p className="text-xs text-muted-foreground">
                        Synced with your swainOffice cloud account
                      </p>
                    </div>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                      Ready
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {EXE_APPS.map((app) => {
                      const Icon = app.icon
                      const highlighted =
                        platform === 'windows' && (selectedExe === 'all' || selectedExe === app.id)
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => {
                            setPlatform('windows')
                            setSelectedExe(app.id)
                          }}
                          className={cn(
                            'rounded-xl border bg-background p-3 text-left transition-all',
                            highlighted
                              ? 'border-foreground/50 ring-1 ring-foreground/15'
                              : 'border-border hover:border-foreground/30',
                          )}
                        >
                          <Icon className={cn('h-4 w-4', app.iconClass)} />
                          <p className="mt-2 text-xs font-medium text-foreground">{app.label}</p>
                          <p className="text-[10px] text-muted-foreground">{app.description}</p>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Install swainOffice on {currentPlatform.label}</DialogTitle>
            <DialogDescription>
              Follow these quick steps to run swainOffice as a standalone desktop app on your PC.
            </DialogDescription>
          </DialogHeader>
          <ol className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
            {currentPlatform.steps.map((step, idx) => (
              <li key={step} className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-foreground font-mono text-[10px] font-semibold text-background">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleDownloadShortcut}>
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Download {currentPlatform.shortcutExt} Shortcut
            </Button>
            <Button type="button" onClick={() => setGuideOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
