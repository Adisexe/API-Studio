import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { corsProxyPlugin } from './vite.cors-proxy.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), corsProxyPlugin()],
})
