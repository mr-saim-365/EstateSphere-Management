import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// EstateSphere Manage runs on its own port so it can run next to EstateSphere Sales (5173).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5174 },
})
