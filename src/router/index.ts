import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/BoardView.vue'),
      meta: { title: 'TerseLog' },
    },
    {
      path: '/boards/:boardId(\\d+)',
      name: 'board',
      component: () => import('@/views/BoardView.vue'),
      meta: { title: '게시판 — TerseLog' },
    },
    {
      // 임시저장을 이어 쓸 때는 ?draft=번호. 게시판을 고르지 않은 임시저장이면 boardId가 없다
      path: '/boards/:boardId(\\d+)?/write',
      name: 'post-create',
      component: () => import('@/views/PostEditorView.vue'),
      meta: { requiresAuth: true, title: '새 글 작성 — TerseLog' },
    },
    {
      path: '/drafts',
      name: 'drafts',
      component: () => import('@/views/DraftsView.vue'),
      meta: { requiresAuth: true, title: '임시저장 목록 — TerseLog' },
    },
    {
      path: '/posts/:postId(\\d+)',
      name: 'post-detail',
      component: () => import('@/views/PostDetailView.vue'),
      meta: { title: '게시글 — TerseLog' },
    },
    {
      path: '/posts/:postId(\\d+)/edit',
      name: 'post-edit',
      component: () => import('@/views/PostEditorView.vue'),
      meta: { requiresAuth: true, title: '글 수정 — TerseLog' },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { guestOnly: true, title: '로그인 — TerseLog' },
    },
    {
      path: '/signup',
      name: 'signup',
      component: () => import('@/views/SignupView.vue'),
      meta: { guestOnly: true, title: '회원가입 — TerseLog' },
    },
    {
      // 구글·GitHub에 등록하는 돌아올 주소. 바꾸면 두 곳의 설정과 백엔드 APP_OAUTH_REDIRECT_BASE도 바꾼다
      path: '/oauth/callback/:provider',
      name: 'oauth-callback',
      component: () => import('@/views/OAuthCallbackView.vue'),
      meta: { title: '로그인 — TerseLog' },
    },
    {
      path: '/verify-email',
      name: 'verify-email',
      component: () => import('@/views/VerifyEmailView.vue'),
      meta: { title: '이메일 인증 — TerseLog' },
    },
    {
      path: '/password-reset',
      name: 'password-reset',
      component: () => import('@/views/PasswordResetView.vue'),
      meta: { title: '비밀번호 재설정 — TerseLog' },
    },
    {
      path: '/terms',
      name: 'terms',
      component: () => import('@/views/LegalView.vue'),
      props: { doc: 'terms' },
      meta: { title: '이용약관 — TerseLog' },
    },
    {
      path: '/privacy',
      name: 'privacy',
      component: () => import('@/views/LegalView.vue'),
      props: { doc: 'privacy' },
      meta: { title: '개인정보 처리방침 — TerseLog' },
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('@/views/SettingsView.vue'),
      meta: { requiresAuth: true, title: '계정 설정 — TerseLog' },
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('@/views/AdminView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true, title: '관리자 콘솔 — TerseLog' },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
      meta: { title: '페이지를 찾을 수 없습니다 — TerseLog' },
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  // 가드가 다른 화면으로 돌려보낸 이동(redirectedFrom)에서는 방금 시도했으므로 다시 하지 않는다
  if (!auth.initialized && !to.redirectedFrom) {
    // 첫 진입과 로그인이 필요한 화면만 복원을 기다린다. 서버 장애로 다시 시도할 때는 공개 화면을 막지 않는다
    const wait = !auth.restoreAttempted || to.meta.requiresAuth
    const restoring = auth.initialize()
    if (wait) await restoring
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  if (to.meta.requiresAdmin && !auth.isAdmin) {
    return { name: 'home' }
  }

  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'home' }
  }

  return true
})

router.afterEach((to) => {
  if (typeof to.meta.title === 'string') {
    document.title = to.meta.title
  }
})

export default router
