<script setup lang="ts">
import { ref } from 'vue'
import { authApi } from '@/api/auth'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useUserForm } from '@/composables/useUserForm'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { validateEmail } from '@/utils/validation'

const auth = useAuthStore()
const toast = useToastStore()

const { fields: form, markSaved } = useUserForm(['email'])
const currentPassword = ref('')

const { submitting, error, submit, clearErrors } = useSubmit(
  async (userId: number, emailChanged: boolean) => {
    const submitted = { ...form }
    await authApi.changeAccount(userId, {
      email: submitted.email.trim(),
      currentPassword: currentPassword.value,
    })
    markSaved(submitted)
    currentPassword.value = ''
    await auth.fetchMe()
    toast.success(
      emailChanged
        ? '이메일이 변경되었습니다. 새 이메일로 발송된 인증 메일을 확인해 주세요.'
        : '이메일이 변경되었습니다.',
    )
  },
  { fallbackError: '이메일 변경에 실패했습니다.' },
)

function validate(): string | null {
  return (
    validateEmail(form.email) ??
    (currentPassword.value ? null : '현재 비밀번호를 입력해주세요.')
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
  const emailChanged = form.email.trim().toLowerCase() !== auth.user.email.toLowerCase()
  await submit(auth.user.id, emailChanged)
}
</script>

<template>
  <BaseCard
    id="settings-account"
    as="section"
    tabindex="-1"
    aria-labelledby="settings-account-title"
    class="scroll-mt-28 outline-none"
  >
    <h2 id="settings-account-title" class="text-[15px] font-semibold tracking-tight text-fg">
      이메일
    </h2>
    <p class="mt-1 mb-[18px] text-[13px] leading-relaxed text-muted">
      <template v-if="auth.user?.hasPassword === false">
        이메일을 바꾸려면 비밀번호로 본인 확인을 해야 합니다. 아래에서 비밀번호를 먼저 설정해 주세요.
      </template>
      <template v-else>로그인할 때 쓰는 이메일입니다. 바꾸려면 현재 비밀번호가 필요합니다. 새 주소로 보낸 인증 메일을 확인해야 다음에 로그인할 수 있으니 주소를 정확히 입력해 주세요.</template>
    </p>

    <AlertBox v-if="error" size="sm" class="mb-4">{{ error }}</AlertBox>

    <form v-if="auth.user?.hasPassword !== false" @submit.prevent="handleSave">
      <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3.5">
        <BaseInput id="set-email" v-model="form.email" label="이메일" type="email" size="md" />
        <BaseInput
          id="set-account-pw"
          v-model="currentPassword"
          label="현재 비밀번호"
          type="password"
          size="md"
          autocomplete="current-password"
          placeholder="본인 확인용"
        />
      </div>

      <div class="mt-[18px] flex justify-end">
        <BaseButton type="submit" variant="secondary" :loading="submitting">
          {{ submitting ? '변경 중...' : '이메일 변경' }}
        </BaseButton>
      </div>
    </form>
  </BaseCard>
</template>
