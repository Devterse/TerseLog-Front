import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:8080'

  return {
    plugins: [vue(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      rollupOptions: {
        output: {
          // 마크다운 렌더링 라이브러리를 이름 있는 청크로 묶는다(글 상세·작성 화면에서만 로드)
          manualChunks(id) {
            if (/node_modules\/(markdown-it|dompurify|linkify-it|mdurl|uc\.micro|entities|punycode)\//.test(id)) {
              return 'markdown'
            }
          },
        },
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '/images': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
