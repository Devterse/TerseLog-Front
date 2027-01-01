<script setup lang="ts">
import { nextTick, onMounted } from 'vue'
import AccountForm from '@/components/settings/AccountForm.vue'
import DangerZone from '@/components/settings/DangerZone.vue'
import NicknameForm from '@/components/settings/NicknameForm.vue'
import PasswordForm from '@/components/settings/PasswordForm.vue'
import PasswordSetup from '@/components/settings/PasswordSetup.vue'
import ScheduleAlertForm from '@/components/settings/ScheduleAlertForm.vue'
import { oauthApi } from '@/api/oauth'
import BaseAvatar from '@/components/base/BaseAvatar.vue'
import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import { useRequest } from '@/composables/useRequest'
import { useScrollSpy } from '@/composables/useScrollSpy'
import { useAuthStore } from '@/stores/auth'
import { OAUTH_PROVIDER_LABEL } from '@/utils/oauth'

const auth = useAuthStore()

// 왼쪽 섹션 메뉴. id는 각 카드(section)의 id와 같다
const SECTIONS = [
  { id: 'settings-profile', label: '프로필' },
  { id: 'settings-account', label: '이메일' },
  { id: 'settings-password', label: '비밀번호' },
  { id: 'settings-alert', label: '일정 알림' },
  { id: 'settings-session', label: '세션' },
  { id: 'settings-withdraw', label: '회원 탈퇴', danger: true },
] as const

const { activeId, goTo, start, refresh } = useScrollSpy(SECTIONS.map((s) => s.id))

// 연결된 구글·GitHub. 부가 정보라 불러오지 못해도 다른 설정은 그대로 쓴다
const { data: linkedProviders, execute: loadLinkedProviders } = useRequest(
  async () => (await oauthApi.getLinkedProviders()).data,
)

// 각 폼은 auth.user를 기준으로 값을 채운다(이미 고친 칸은 유지, useUserForm)
onMounted(async () => {
  start()
  void loadLinkedProviders()
  await auth.fetchMe()
  // 프로필 카드는 user가 생긴 뒤에 그려질 수 있으므로 다시 관찰한다
  await nextTick()
  refresh()
})
</script>

<template>
  <div class="mx-auto flex max-w-[1080px] flex-col gap-6 px-4 pt-10 pb-24 sm:px-6 sm:pt-14 md:flex-row md:gap-12">
    <aside class="md:sticky md:top-[84px] lg:top-14 md:w-[200px] md:shrink-0 md:self-start">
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
          @click.prevent="goTo(s.id)"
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
        <BaseAvatar :name="auth.user.nickname" size="xl" />
        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <p class="flex flex-wrap items-center gap-2 text-[17px] font-semibold tracking-tight text-fg">
            <span class="min-w-0 wrap-anywhere">{{ auth.user.nickname }}</span>
            <BaseBadge :variant="auth.isAdmin ? 'accent' : 'default'">
              {{ auth.isAdmin ? 'ADMIN' : 'USER' }}
            </BaseBadge>
          </p>
          <p class="truncate font-mono text-xs text-muted" :title="auth.user.email">{{ auth.user.email }}</p>
        </div>
        <BaseBadge v-for="provider in linkedProviders" :key="provider">
          {{ OAUTH_PROVIDER_LABEL[provider] }} 연결됨
        </BaseBadge>
        <BaseBadge v-if="auth.user.emailVerified" variant="success" dot>이메일 인증됨</BaseBadge>
        <BaseBadge v-else variant="warning" dot>이메일 미인증</BaseBadge>
      </BaseCard>

      <NicknameForm />
      <AccountForm />
      <PasswordSetup v-if="auth.user?.hasPassword === false" />
      <PasswordForm v-else />
      <ScheduleAlertForm />
      <DangerZone :linked-providers="linkedProviders ?? []" />
    </div>
  </div>
</template>
