import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In development, forward the course's forms to the forms app (`npm run dev` in
// ~/__DEV/assesment-form, port 3000), the way vercel.json does in production.
const FORMS = '^/classes/experimental-tools-f26/(midterm|_next|api)'
// Prototyping's deployment of the same app: NEXT_PUBLIC_COURSE=prototyping-sp27 npm run dev -- --port 3001
const PROTOTYPING = '^/classes/prototyping-sp27/(midterm|final|_next|api)'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      [FORMS]: { target: 'http://localhost:3000', ws: true },
      [PROTOTYPING]: { target: 'http://localhost:3001', ws: true },
    },
  },
})
