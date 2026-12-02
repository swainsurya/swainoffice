import fs from 'fs'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

function serveExeFilesPlugin(): Plugin {
  const exeDir = path.resolve(import.meta.dirname, './exefiles')
  const middleware = (
    req: { url?: string },
    res: {
      setHeader: (name: string, value: string | number) => void
      end: (chunk?: Buffer) => void
    },
    next: () => void,
  ) => {
    const urlPath = (req.url ?? '').split('?')[0]
    if (!urlPath.startsWith('/exefiles/')) {
      next()
      return
    }
    const fileName = path.basename(urlPath)
    if (!fileName.endsWith('.exe')) {
      next()
      return
    }
    const filePath = path.join(exeDir, fileName)
    if (!fs.existsSync(filePath)) {
      next()
      return
    }
    const stat = fs.statSync(filePath)
    res.setHeader('Content-Type', 'application/octet-stream')
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`)
    res.setHeader('Content-Length', stat.size)
    fs.createReadStream(filePath).pipe(res as unknown as NodeJS.WritableStream)
  }

  return {
    name: 'serve-exefiles',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), serveExeFilesPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
