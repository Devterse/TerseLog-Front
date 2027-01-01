<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Bell, ChevronLeft, ChevronRight, KeyRound, LogOut, UserRound, X } from '@lucide/vue'
import { oauthApi } from '@/api/oauth'
import BaseAvatar from '@/components/base/BaseAvatar.vue'
import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import IconButton from '@/components/base/IconButton.vue'
import AccountForm from '@/components/settings/AccountForm.vue'
import DangerZone from '@/components/settings/DangerZone.vue'
import NicknameForm from '@/components/settings/NicknameForm.vue'
import PasswordForm from '@/components/settings/PasswordForm.vue'
import PasswordSetup from '@/components/settings/PasswordSetup.vue'
import ScheduleAlertForm from '@/components/settings/ScheduleAlertForm.vue'
import { useRequest } from '@/composables/useRequest'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { OAUTH_PROVIDER_LABEL } from '@/utils/oauth'

// 보던 화면 위에 뜨는 설정 창. 넓은 화면은 왼쪽에서 항목을 고르고, 휴대폰은 항목 목록에서 하나씩 들어간다
const SECTIONS = [
  { id: 'account', label: '계정', icon: UserRound },
  { id: 'password', label: '비밀번호', icon: KeyRound },
  { id: 'alert', label: '알림', icon: Bell },
  { id: 'leave', label: '로그아웃·탈퇴', icon: LogOut },
] as const

const auth = useAuthStore()
const settings = useSettingsStore()
const titleRef = ref<HTMLElement | null>(null)
const contentRef = ref<HTMLElement | null>(null)

const shown = computed(() => settings.isOpen && auth.user !== null)
const current = computed(() => SECTIONS.find((s) => s.id === settings.section) ?? SECTIONS[0])

// 연결된 구글·GitHub. 부가 정보라 불러오지 못해도 다른 설정은 그대로 쓴다
const { data: linkedProviders, execute: loadLinkedProviders } = useRequest(
  async () => (await oauthApi.getLinkedProviders()).data,
)

// 각 폼은 auth.user를 기준으로 값을 채운다(이미 고친 칸은 유지, useUserForm)
watch(
  shown,
  (open) => {
    if (!open) return
    void loadLinkedProviders()
    auth.fetchMe().catch(() => {
      // 이미 받아 둔 회원 정보로 그린다
    })
  },
  { immediate: true },
)

watch(
  () => settings.section,
  async () => {
    await nextTick()
    if (contentRef.value) contentRef.value.scrollTop = 0
    // 휴대폰에서는 방금 누른 버튼이 숨으므로 초점을 창 안에 남긴다
    if (document.activeElement?.checkVisibility?.() === false) titleRef.value?.focus()
  },
)
</script>

<template>
  <BaseModal :open="shown" size="xl" label="설정" @close="settings.close()">
    <header class="flex h-[60px] shrink-0 items-center gap-1 border-b border-line pr-3 pl-5">
      <IconButton v-if="settings.section" label="설정 목록" size="xl" class="-ml-3 sm:hidden" @click="settings.open()">
        <ChevronLeft :size="21" aria-hidden="true" />
      </IconButton>
      <h2 ref="titleRef" tabindex="-1" class="flex-1 text-[17px] font-bold text-fg outline-none">
        <span class="max-sm:hidden">설정</span>
        <span class="sm:hidden">{{ settings.section ? current.label : '설정' }}</span>
      </h2>
      <IconButton label="닫기" size="xl" @click="settings.close()"><X :size="20" aria-hidden="true" /></IconButton>
    </header>

    <div class="flex min-h-0 flex-1">
      <nav
        aria-label="설정 항목"
        class="w-full shrink-0 p-5 sm:w-[208px] sm:border-r sm:border-line sm:p-3"
        :class="settings.section && 'max-sm:hidden'"
      >
        <ul class="overflow-hidden max-sm:rounded-3xl max-sm:bg-surface-2 sm:flex sm:flex-col sm:gap-0.5">
          <li v-for="item in SECTIONS" :key="item.id">
            <button
              type="button"
              :aria-current="item === current ? 'true' : undefined"
              class="flex min-h-[54px] w-full cursor-pointer items-center gap-3 px-5 text-left text-base text-fg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset sm:min-h-10 sm:rounded-xl sm:px-3 sm:text-[15px] sm:hover:bg-surface-2"
              :class="item === current ? 'sm:bg-surface-2 sm:font-semibold' : 'sm:font-medium'"
              @click="settings.open(item.id)"
            >
              <component
                :is="item.icon"
                :size="19"
                :stroke-width="1.75"
                class="shrink-0 text-fg-2"
                :class="item === current && 'sm:text-accent'"
                aria-hidden="true"
              />
              <span class="flex-1">{{ item.label }}</span>
              <ChevronRight :size="18" class="text-muted sm:hidden" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </nav>

      <!-- v-show: 다른 항목을 보고 와도 쓰던 값이 남는다 -->
      <div
        ref="contentRef"
        class="thin-scroll min-w-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7"
        :class="!settings.section && 'max-sm:hidden'"
      >
        <div v-show="current.id === 'account'">
          <div v-if="auth.user" class="flex flex-wrap items-center gap-4 pb-6">
            <BaseAvatar :name="auth.user.nickname" size="xl" />
            <div class="min-w-0 flex-1">
              <p class="flex flex-wrap items-center gap-2 text-[17px] font-semibold text-fg">
                <span class="min-w-0 wrap-anywhere">{{ auth.user.nickname }}</span>
                <BaseBadge v-if="auth.isAdmin" variant="accent">관리자</BaseBadge>
              </p>
              <p class="truncate text-sm text-muted" :title="auth.user.email">
                {{ auth.user.emailVerified ? '인증됨' : '인증 필요' }} · {{ auth.user.email }}
              </p>
            </div>
            <BaseBadge v-for="provider in linkedProviders" :key="provider">
              {{ OAUTH_PROVIDER_LABEL[provider] }} 연결됨
            </BaseBadge>
          </div>
          <NicknameForm />
          <AccountForm />
        </div>
        <div v-show="current.id === 'password'">
          <PasswordSetup v-if="auth.user?.hasPassword === false" />
          <PasswordForm v-else />
        </div>
        <div v-show="current.id === 'alert'"><ScheduleAlertForm /></div>
        <div v-show="current.id === 'leave'"><DangerZone :linked-providers="linkedProviders ?? []" /></div>
      </div>
    </div>
  </BaseModal>
</template>
