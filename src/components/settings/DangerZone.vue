<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { LogOut } from 'lucide-vue-next'
import { authApi } from '@/api/auth'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { getErrorMessage } from '@/utils/error'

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

function openWithdraw() {
  withdrawOpen.value = true
  withdrawPassword.value = ''
  clearErrors()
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
        계정 정보는 익명화되어 복구할 수 없으며, 작성한 글·댓글은 "탈퇴한 회원"으로 남습니다.
      </p>
    </div>
    <BaseButton variant="danger" @click="openWithdraw">회원 탈퇴</BaseButton>
  </BaseCard>

  <BaseModal
    :open="withdrawOpen"
    :closable="!withdrawing"
    title="정말 탈퇴하시겠습니까?"
    description="탈퇴 후에는 계정을 복구할 수 없습니다. 본인 확인을 위해 현재 비밀번호를 입력하세요."
    @close="withdrawOpen = false"
  >
    <AlertBox v-if="withdrawError" size="sm" class="mb-4">{{ withdrawError }}</AlertBox>

    <div class="mb-5">
      <BaseInput
        id="withdraw-pw"
        v-model="withdrawPassword"
        label="현재 비밀번호"
        type="password"
        autocomplete="current-password"
      />
    </div>

    <template #footer>
      <BaseButton variant="ghost" size="sm" :disabled="withdrawing" @click="withdrawOpen = false">
        취소
      </BaseButton>
      <BaseButton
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
