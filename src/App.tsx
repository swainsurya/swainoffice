import { RouterProvider } from 'react-router'
import { router } from '@/app/router'
import { ThemeProvider } from '@/components/shared/ThemeProvider'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthListener } from '@/features/auth/AuthListener'

export function App() {
  return (
    <ThemeProvider>
      <TooltipProvider>
        <AuthListener />
        <RouterProvider router={router} />
        <Toaster position="bottom-right" richColors closeButton />
      </TooltipProvider>
    </ThemeProvider>
  )
}

export default App
