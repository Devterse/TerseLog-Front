import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'worker/**/*.test.ts'],
    // 개인 .env 값에 따라 결과가 달라지지 않게 한다
    env: { VITE_API_BASE_URL: '' },
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
  },
})
