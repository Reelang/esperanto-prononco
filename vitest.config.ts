import { defineConfig } from 'vitest/config'

// only the plain logic in src/lib has tests
export default defineConfig({ test: { root: __dirname, include: ['src/**/*.test.ts'], environment: 'node' } })
