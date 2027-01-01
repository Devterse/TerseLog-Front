<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { LogOut } from '@lucide/vue'
import { authApi } from '@/api/auth'
import { oauthApi } from '@/api/oauth'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import type { OAuthProvider } from '@/types/api'
import { getErrorMessage } from '@/utils/error'
import { goToProvider, OAUTH_PROVIDER_LABEL } from '@/utils/oauth'

// 내 계정에 연결된 구글·GitHub. 비밀번호가 없는 회원은 이 계정으로 본인 확인을 하고 탈퇴한다
const props = defineProps<{ linkedProviders: OAuthProvider[] }>()

const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()

const loggingOutAll = ref(false)

async function handleLogoutAll() {
  if (!window.confirm('현재 기기를 포함해 로그인된 모든 기기에서 로그아웃할까요?')) return
  loggingOutAll.value = true
  try {
    await auth.logoutAll()
    toast.info('모든 기기에서 로그아웃되었습니다.')
    router.replace({ name: 'login' })
  } catch (err) {
    toast.error(getErrorMessage(err, '처리 중 오류가 발생했습니다.'))
    // 토큰 갱신까지 실패해 세션이 이미 끝난 경우
    if (!auth.isAuthenticated) router.replace({ name: 'login' })
  } finally {
    loggingOutAll.value = false
  }
}

const withdrawOpen = ref(false)
const withdrawPassword = ref('')

const { submitting: withdrawing, error: withdrawError, submit, clearErrors } = useSubmit(
  async (userId: number) => {
    await authApi.withdraw(userId, { currentPassword: withdrawPassword.value })
    auth.clearSession()
    withdrawOpen.value = false
    toast.info('회원 탈퇴가 완료되었습니다.')
    router.replace({ name: 'home' })
  },
  { fallbackError: '회원 탈퇴에 실패했습니다.' },
)

const passwordless = computed(() => auth.user?.hasPassword === false)
const withdrawDescription = computed(() => {
  const warning = '탈퇴 후에는 계정을 복구할 수 없습니다.'
  if (!passwordless.value) return `${warning} 본인 확인을 위해 현재 비밀번호를 입력하세요.`
  return props.linkedProviders.length
    ? `${warning} 아래 버튼을 눌러 가입한 계정으로 본인 확인을 마치면 바로 탈퇴됩니다.`
    : '연결된 계정을 불러오지 못했습니다. 새로고침한 뒤 다시 시도하거나, 비밀번호를 먼저 설정해 주세요.'
})

const {
  submitting: leaving,
  error: leaveError,
  submit: submitProviderWithdraw,
  clearErrors: clearLeaveErrors,
} = useSubmit(
  async (provider: OAuthProvider) => {
    const { data } = await oauthApi.startWithdraw(provider)
    goToProvider(data.authorizationUrl, { purpose: 'withdraw', redirect: '/' })
  },
  { fallbackError: '본인 확인 화면을 열지 못했습니다.' },
)

async function handleProviderWithdraw(provider: OAuthProvider) {
  clearLeaveErrors()
  await submitProviderWithdraw(provider)
}

function openWithdraw() {
  withdrawOpen.value = true
  withdrawPassword.value = ''
  clearErrors()
  clearLeaveErrors()
}

async function handleWithdraw() {
  if (!auth.user) return
  clearErrors()
  if (!withdrawPassword.value) {
    withdrawError.value = '현재 비밀번호를 입력해주세요.'
    return
  }
  await submit(auth.user.id)
}
</script>

<template>
  <!-- 세션 -->
  <BaseCard
    id="settings-session"
    as="section"
    tabindex="-1"
    aria-labelledby="settings-session-title"
    class="flex scroll-mt-28 flex-wrap items-center justify-between gap-3 outline-none"
  >
    <div class="min-w-0 flex-1 basis-60">
      <h2 id="settings-session-title" class="text-[15px] font-semibold tracking-tight text-fg">
        모든 기기에서 로그아웃
      </h2>
      <p class="mt-0.5 text-[13px] leading-relaxed text-muted">
        다른 브라우저나 기기를 포함해 로그인된 모든 세션을 즉시 종료합니다.
      </p>
    </div>
    <BaseButton variant="secondary" :loading="loggingOutAll" @click="handleLogoutAll">
      <LogOut :size="14" aria-hidden="true" />
      {{ loggingOutAll ? '처리 중...' : '모든 기기 로그아웃' }}
    </BaseButton>
  </BaseCard>

  <!-- 회원 탈퇴(위험 영역) -->
  <BaseCard
    as="section"
    variant="danger"
    id="settings-withdraw"
    tabindex="-1"
    aria-labelledby="settings-withdraw-title"
    class="flex scroll-mt-28 flex-wrap items-center justify-between gap-3 outline-none"
  >
    <div class="min-w-0 flex-1 basis-60">
      <h2 id="settings-withdraw-title" class="text-[15px] font-semibold tracking-tight text-danger">
        회원 탈퇴
      </h2>
      <p class="mt-0.5 text-[13px] leading-relaxed text-muted">
        계정 정보는 익명화되고 임시저장한 글, 나만 보기 글, 일정은 지워져 복구할 수 없으며, 공개한 글·댓글은 "탈퇴한 회원"으로 남습니다.
      </p>
    </div>
    <BaseButton variant="danger" @click="openWithdraw">회원 탈퇴</BaseButton>
  </BaseCard>

  <BaseModal
    :open="withdrawOpen"
    :closable="!withdrawing && !leaving"
    title="정말 탈퇴하시겠습니까?"
    :description="withdrawDescription"
    @close="withdrawOpen = false"
  >
    <AlertBox v-if="withdrawError || leaveError" size="sm" class="mb-4">{{ withdrawError || leaveError }}</AlertBox>

    <div v-if="passwordless" class="mb-5 flex flex-col gap-2">
      <BaseButton
        v-for="provider in linkedProviders"
        :key="provider"
        variant="danger-outline"
        block
        :disabled="leaving"
        @click="handleProviderWithdraw(provider)"
      >
        {{ OAUTH_PROVIDER_LABEL[provider] }}로 확인하고 탈퇴
      </BaseButton>
    </div>
    <div v-else class="mb-5">
      <BaseInput
        id="withdraw-pw"
        v-model="withdrawPassword"
        label="현재 비밀번호"
        type="password"
        autocomplete="current-password"
      />
    </div>

    <template #footer>
      <BaseButton variant="ghost" size="sm" :disabled="withdrawing || leaving" @click="withdrawOpen = false">
        취소
      </BaseButton>
      <BaseButton
        v-if="!passwordless"
        variant="danger"
        size="sm"
        :disabled="!withdrawPassword"
        :loading="withdrawing"
        @click="handleWithdraw"
      >
        {{ withdrawing ? '처리 중...' : '탈퇴 확인' }}
      </BaseButton>
    </template>
  </BaseModal>
</template>
