import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react(),{
    name:'runtime-art-manifest',
    resolveId(id){if(id==='virtual:runtime-art')return '\0runtime-art-manifest'},
    load(id){
      if(id!=='\0runtime-art-manifest')return
      const path=fileURLToPath(new URL('./public/art/redesign/manifest.json',import.meta.url))
      this.addWatchFile(path)
      return `export default ${JSON.stringify(JSON.parse(readFileSync(path,'utf8')))}`
    },
    handleHotUpdate(ctx){
      if(ctx.file!==fileURLToPath(new URL('./public/art/redesign/manifest.json',import.meta.url)))return
      const mod=ctx.server.moduleGraph.getModuleById('\0runtime-art-manifest')
      if(mod)return [mod]
    },
  }],
  server: { host: '0.0.0.0', allowedHosts: ['.e2b.app'] },
  preview: { host: '0.0.0.0', allowedHosts: ['.e2b.app'] },
  build: { chunkSizeWarningLimit: 1300, rollupOptions: { output: { manualChunks(id) { if (id.includes('/phaser/')) return 'world-engine' } } } },
  test: { include: ['tests/**/*.test.ts'] },
})
