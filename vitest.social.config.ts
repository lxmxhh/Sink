import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const require = createRequire(import.meta.url)
const vue = createRequire(require.resolve('nuxt/package.json')).resolve('vue')

export default defineConfig({
  resolve: {
    alias: {
      vue,
      '#shared': fileURLToPath(new URL('./shared', import.meta.url)),
      '@': fileURLToPath(new URL('./app', import.meta.url)),
    },
  },
  test: {
    include: ['tests/unit/social-links.spec.ts', 'tests/unit/use-social-link-batch.spec.ts'],
  },
})
