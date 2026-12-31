import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// In development, forward the course's forms to the forms app (`npm run dev` in
// ~/__DEV/assesment-form, port 3000), the way vercel.json does in production.
const FORMS = '^/classes/experimental-tools-f26/(midterm|meet|final|_next|api)'
// Prototyping's deployment of the same app: NEXT_PUBLIC_COURSE=prototyping-sp27 npm run dev -- --port 3001
const PROTOTYPING = '^/classes/prototyping-sp27/(midterm|final|_next|api)'

/** Runs server/app.ts for /api in development, the way api/index.ts does on Vercel. */
const server: Plugin = {
  name: 'site-server',
  configureServer(vite) {
    vite.middlewares.use('/api', async (req, res) => {
      const { handle } = (await vite.ssrLoadModule('/server/app.ts')) as typeof import('./server/app')
      const chunks: Buffer[] = []
      for await (const c of req) chunks.push(c)
      const url = new URL(req.url ?? '/', `http://${req.headers.host}`)
      const headers = new Headers(Object.entries(req.headers).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v] as [string, string]] : [])))
      const body = req.method === 'GET' ? undefined : Buffer.concat(chunks)
      const answer = await handle(new Request(url, { method: req.method, headers, body }), url.pathname)
      res.statusCode = answer.status
      answer.headers.forEach((v, k) => res.setHeader(k, v))
      res.end(Buffer.from(await answer.arrayBuffer()))
    })
  },
}

export default defineConfig(({ mode }) => {
  // The server's settings (DATABASE_URL, S3_…) from .env.local. Only VITE_ names reach the browser.
  const env = loadEnv(mode, process.cwd(), '')
  for (const k of Object.keys(env)) process.env[k] ??= env[k]
  return {
    plugins: [react(), server],
    server: {
      proxy: {
        [FORMS]: { target: 'http://localhost:3000', ws: true },
        [PROTOTYPING]: { target: 'http://localhost:3001', ws: true },
        ...(env.S3_ENDPOINT && {
          '/files': { target: env.S3_ENDPOINT, changeOrigin: true, rewrite: (p: string) => p.replace('/files/', '/uploads/') },
        }),
      },
    },
  }
})
