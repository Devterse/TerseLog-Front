<script setup lang="ts">
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '@/api/auth'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { PASSWORD_HINT, validatePassword, validatePasswordConfirm } from '@/utils/validation'

const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()

const form = reactive({ currentPassword: '', newPassword: '', newPasswordConfirm: '' })

const { submitting, error, submit, clearErrors } = useSubmit(
  async (userId: number) => {
    await authApi.changePassword(userId, {
      currentPassword: form.currentPassword,
      newPassword: form.newPassword,
    })
    auth.clearSession()
    toast.success('비밀번호가 변경되었습니다. 새 비밀번호로 다시 로그인해 주세요.')
    router.replace({ name: 'login' })
  },
  { fallbackError: '비밀번호 변경에 실패했습니다.' },
)

function validate(): string | null {
  if (!form.currentPassword) return '현재 비밀번호를 입력해주세요.'
  return (
    validatePassword(form.newPassword) ??
    validatePasswordConfirm(form.newPassword, form.newPasswordConfirm, '새 비밀번호')
  )
}

async function handleSave() {
  if (!auth.user) return
  clearErrors()
  const err = validate()
  if (err) {
    error.value = err
    return
  }
  await submit(auth.user.id)
}
</script>

<template>
  <BaseCard
    id="settings-password"
    as="section"
    tabindex="-1"
    aria-labelledby="settings-password-title"
    class="scroll-mt-28 outline-none"
  >
    <h2 id="settings-password-title" class="text-[15px] font-semibold tracking-tight text-fg">
      비밀번호 변경
    </h2>
    <p class="mt-1 mb-[18px] text-[13px] leading-relaxed text-muted">
      변경하면 보안을 위해 모든 기기의 세션이 만료되며 다시 로그인해야 합니다.
    </p>

    <AlertBox v-if="error" size="sm" class="mb-4">{{ error }}</AlertBox>

    <form @submit.prevent="handleSave">
      <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3.5">
        <BaseInput
          id="pw-current"
          v-model="form.currentPassword"
          label="현재 비밀번호"
          type="password"
          size="md"
          autocomplete="current-password"
        />
        <BaseInput
          id="pw-new"
          v-model="form.newPassword"
          label="새 비밀번호"
          type="password"
          size="md"
          autocomplete="new-password"
          :hint="PASSWORD_HINT"
        />
        <BaseInput
          id="pw-confirm"
          v-model="form.newPasswordConfirm"
          label="새 비밀번호 확인"
          type="password"
          size="md"
          autocomplete="new-password"
        />
      </div>

      <div class="mt-[18px] flex justify-end">
        <BaseButton type="submit" variant="secondary" :loading="submitting">
          {{ submitting ? '변경 중...' : '비밀번호 변경' }}
        </BaseButton>
      </div>
    </form>
  </BaseCard>
</template>
