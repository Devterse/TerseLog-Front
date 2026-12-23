<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import AccountForm from '@/components/settings/AccountForm.vue'
import DangerZone from '@/components/settings/DangerZone.vue'
import NicknameForm from '@/components/settings/NicknameForm.vue'
import PasswordForm from '@/components/settings/PasswordForm.vue'
import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import { useAuthStore } from '@/stores/auth'
import { avatarInitial } from '@/utils/avatar'

const auth = useAuthStore()

// 왼쪽 섹션 메뉴. id는 각 카드(section)의 id와 같다
const SECTIONS = [
  { id: 'settings-profile', label: '프로필' },
  { id: 'settings-account', label: '계정 정보' },
  { id: 'settings-password', label: '비밀번호' },
  { id: 'settings-session', label: '세션' },
  { id: 'settings-withdraw', label: '회원 탈퇴', danger: true },
] as const

const activeId = ref<string>(SECTIONS[0].id)

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// 라우터 해시 이동 대신 직접 스크롤한다(scroll-margin으로 sticky 헤더 높이만큼 띄움)
function goToSection(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  activeId.value = id
  // 스크롤이 실제로 끝날 때까지 클릭한 섹션을 활성으로 고정한다.
  // 이미 목표 위치이거나 문서 끝이라 더 움직이지 않으면 스크롤 이벤트가 오지 않으므로 lock을 걸지 않는다
  // (활성은 클릭한 섹션으로 둔 채, 다음 사용자 스크롤부터 다시 따라간다)
  if (willScroll(el)) startLock()
  else releaseLock()
  el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  el.focus({ preventScroll: true })
}

// scrollIntoView(block: start)가 실제로 창을 움직일지 계산한다(scroll-margin-top 반영, 0~문서 끝으로 제한)
function willScroll(el: HTMLElement): boolean {
  const marginTop = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  const target = el.getBoundingClientRect().top + window.scrollY - marginTop
  const clamped = Math.min(Math.max(target, 0), maxScroll)
  return Math.abs(clamped - window.scrollY) > 2
}

// 메뉴 클릭 lock: scrollend(지원 시)로 푼다. 미지원이면 첫 scroll 이벤트를 받은 뒤부터
// scroll이 IDLE_MS 동안 멈추면 푼다(느린 프레임에서 첫 이벤트가 늦게 와도 먼저 풀리지 않게).
// MAX_LOCK_MS 뒤에는 무조건 푼다.
const IDLE_MS = 120
const MAX_LOCK_MS = 3000
const supportsScrollEnd = typeof window !== 'undefined' && 'onscrollend' in window
let locked = false
let idleTimer: ReturnType<typeof setTimeout> | undefined
let maxTimer: ReturnType<typeof setTimeout> | undefined

function onLockScroll() {
  clearTimeout(idleTimer)
  idleTimer = setTimeout(releaseLock, IDLE_MS)
}

function startLock() {
  releaseLock()
  locked = true
  if (supportsScrollEnd) window.addEventListener('scrollend', releaseLock)
  else window.addEventListener('scroll', onLockScroll, { passive: true })
  maxTimer = setTimeout(releaseLock, MAX_LOCK_MS)
}

// 풀 때 활성을 다시 계산하지 않는다(클릭한 섹션을 유지). 다음 스크롤부터 다시 따라간다
function releaseLock() {
  locked = false
  clearTimeout(idleTimer)
  clearTimeout(maxTimer)
  idleTimer = undefined
  maxTimer = undefined
  window.removeEventListener('scroll', onLockScroll)
  window.removeEventListener('scrollend', releaseLock)
}

// 화면에 보이는 섹션 중 가장 위의 것을 메뉴에서 활성으로 표시한다.
// 페이지 맨 아래에 닿으면 마지막 섹션을 활성으로 한다(아래쪽 섹션은 관찰 영역까지 올라오지 못함)
const visible = new Set<string>()
let observer: IntersectionObserver | null = null
// fetchMe 대기 중 언마운트되면 그 뒤에 observer를 다시 만들지 않는다
let unmounted = false

// 문서가 실제로 스크롤될 때만 맨 아래 규칙을 쓴다(짧은 페이지는 처음부터 맨 아래라 첫 섹션이 활성이어야 함)
function isAtBottom(): boolean {
  const { scrollHeight } = document.documentElement
  const canScroll = scrollHeight > window.innerHeight + 8
  return canScroll && window.innerHeight + window.scrollY >= scrollHeight - 2
}

function updateActive() {
  // lock 중에는 맨 아래 규칙도 관찰 결과도 적용하지 않는다
  if (locked) return
  if (isAtBottom()) {
    activeId.value = SECTIONS[SECTIONS.length - 1].id
    return
  }
  const first = SECTIONS.find((s) => visible.has(s.id))
  if (first) activeId.value = first.id
}

function observeSections() {
  observer?.disconnect()
  visible.clear()
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id)
        else visible.delete(entry.target.id)
      }
      updateActive()
    },
    { rootMargin: '-120px 0px -55% 0px' },
  )
  for (const s of SECTIONS) {
    const el = document.getElementById(s.id)
    if (el) observer.observe(el)
  }
}

// 각 폼은 auth.user를 기준으로 값을 채운다
onMounted(async () => {
  window.addEventListener('scroll', updateActive, { passive: true })
  observeSections()
  await auth.fetchMe()
  // 프로필 카드는 user가 생긴 뒤에 그려질 수 있으므로 다시 관찰한다
  await nextTick()
  if (unmounted) return
  observeSections()
})

onBeforeUnmount(() => {
  unmounted = true
  window.removeEventListener('scroll', updateActive)
  releaseLock()
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <div class="mx-auto flex max-w-[1080px] flex-col gap-6 px-4 pt-10 pb-24 sm:px-6 sm:pt-14 md:flex-row md:gap-12">
    <aside class="md:sticky md:top-[84px] md:w-[200px] md:shrink-0 md:self-start">
      <h1 class="text-gradient mb-4 pb-1 text-[28px] leading-tight font-semibold tracking-[-0.04em] md:mb-5">
        설정
      </h1>
      <nav
        aria-label="설정 메뉴"
        class="no-scrollbar flex gap-0.5 overflow-x-auto text-sm md:flex-col md:overflow-visible"
      >
        <a
          v-for="s in SECTIONS"
          :key="s.id"
          :href="`#${s.id}`"
          :aria-current="activeId === s.id ? 'location' : undefined"
          class="shrink-0 rounded-lg px-2.5 py-2 whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent"
          :class="[
            activeId === s.id ? 'bg-surface-2' : 'hover:bg-surface-2',
            'danger' in s ? 'text-danger' : activeId === s.id ? 'text-fg' : 'text-muted hover:text-fg',
          ]"
          @click.prevent="goToSection(s.id)"
        >
          {{ s.label }}
        </a>
      </nav>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col gap-4">
      <!-- 프로필 요약 -->
      <BaseCard
        v-if="auth.user"
        id="settings-profile"
        as="section"
        tabindex="-1"
        aria-label="프로필 요약"
        class="flex scroll-mt-28 flex-wrap items-center gap-4 outline-none"
      >
        <span
          class="inline-flex size-14 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-[22px] font-semibold text-fg"
          aria-hidden="true"
        >
          {{ avatarInitial(auth.user.nickname) }}
        </span>
        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <p class="flex flex-wrap items-center gap-2 text-[17px] font-semibold tracking-tight text-fg">
            <span class="min-w-0 wrap-anywhere">{{ auth.user.nickname }}</span>
            <BaseBadge :variant="auth.isAdmin ? 'accent' : 'default'">
              {{ auth.isAdmin ? 'ADMIN' : 'USER' }}
            </BaseBadge>
          </p>
          <!-- 아이디·이메일은 각각 한 덩어리로 줄을 바꾸고, 그래도 넘치면 말줄임 + title -->
          <p class="flex min-w-0 flex-wrap gap-x-1.5 font-mono text-xs text-muted">
            <span class="max-w-full truncate" :title="`@${auth.user.username}`">@{{ auth.user.username }}</span>
            <span aria-hidden="true">·</span>
            <span class="max-w-full truncate" :title="auth.user.email">{{ auth.user.email }}</span>
          </p>
        </div>
        <BaseBadge v-if="auth.user.emailVerified" variant="success" dot>이메일 인증됨</BaseBadge>
        <BaseBadge v-else variant="warning" dot>이메일 미인증</BaseBadge>
      </BaseCard>

      <NicknameForm />
      <AccountForm />
      <PasswordForm />
      <DangerZone />
    </div>
  </div>
</template>
