/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({mode}) => ({
  base: mode === 'preview' ? './' : '/',
  build: { license: { fileName: "THIRD-PARTY.txt" } },
  plugins: [react(), ...(mode === 'preview' ? [{
    name: 'read-only-entry',
    transformIndexHtml: {
      order:'pre' as const,
      handler: (html:string) => html.replace('/src/main.tsx','/src/preview.tsx')
        .replace('Local practice demo','Read-only practice tour')
        .replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; connect-src \'none\'; form-action \'none\'; object-src \'none\'; base-uri \'none\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data:">')
    },
  }]:[])],
  server: {
    port: 5173,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
  },
}))
