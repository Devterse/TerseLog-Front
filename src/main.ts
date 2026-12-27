import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { recoverFromStaleChunk } from './router/staleChunk'
import { useThemeStore } from './stores/theme'
import { useToastStore } from './stores/toast'
import './styles/main.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
// 첫 이동은 app.use(router)에서 시작하므로 그 전에 등록한다
recoverFromStaleChunk(router, {
  openPage: (path) => window.location.assign(path),
  onOffline: () => useToastStore(pinia).error('인터넷 연결을 확인한 뒤 다시 시도해 주세요.'),
})
app.use(router)

const themeStore = useThemeStore(pinia)
themeStore.initialize()

app.mount('#app')
