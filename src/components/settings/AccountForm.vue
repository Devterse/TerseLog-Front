<script setup lang="ts">
import { reactive, watch } from 'vue'
import { authApi } from '@/api/auth'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { validateEmail, validateUsername } from '@/utils/validation'

const auth = useAuthStore()
const toast = useToastStore()

const form = reactive({ username: '', email: '', currentPassword: '' })

watch(
  () => auth.user,
  (user) => {
    if (!user) return
    form.username = user.username
    form.email = user.email
  },
  { immediate: true },
)

const { submitting, error, submit, clearErrors } = useSubmit(
  async (userId: number, emailChanged: boolean) => {
    await authApi.changeAccount(userId, {
      username: form.username.trim(),
      email: form.email.trim(),
      currentPassword: form.currentPassword,
    })
    form.currentPassword = ''
    await auth.fetchMe()
    toast.success(
      emailChanged
        ? '계정 정보가 변경되었습니다. 새 이메일로 발송된 인증 메일을 확인해 주세요.'
        : '계정 정보가 변경되었습니다.',
    )
  },
  { fallbackError: '계정 정보 변경에 실패했습니다.' },
)

function validate(): string | null {
  return (
    validateUsername(form.username) ??
    validateEmail(form.email) ??
    (form.currentPassword ? null : '현재 비밀번호를 입력해주세요.')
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
      계정 정보
    </h2>
    <p class="mt-1 mb-[18px] text-[13px] leading-relaxed text-muted">
      아이디·이메일을 바꾸려면 현재 비밀번호가 필요합니다. 이메일을 바꾸면 새 주소로 인증 메일이 발송됩니다.
    </p>

    <AlertBox v-if="error" size="sm" class="mb-4">{{ error }}</AlertBox>

    <form @submit.prevent="handleSave">
      <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3.5">
        <BaseInput id="set-username" v-model="form.username" label="아이디" size="md" />
        <BaseInput id="set-email" v-model="form.email" label="이메일" type="email" size="md" />
        <BaseInput
          id="set-account-pw"
          v-model="form.currentPassword"
          label="현재 비밀번호"
          type="password"
          size="md"
          autocomplete="current-password"
          placeholder="본인 확인용"
        />
      </div>

      <div class="mt-[18px] flex justify-end">
        <BaseButton type="submit" variant="secondary" :loading="submitting">
          {{ submitting ? '변경 중...' : '계정 정보 변경' }}
        </BaseButton>
      </div>
    </form>
  </BaseCard>
</template>
