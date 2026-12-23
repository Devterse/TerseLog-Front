<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { authApi } from '@/api/auth'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useToastStore } from '@/stores/toast'
import { validateEmail, validatePassword } from '@/utils/validation'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()

const token = computed(() =>
  typeof route.query.token === 'string' ? route.query.token.trim() : '',
)

// 토큰이 없을 때: 재설정 메일 요청
const email = ref('')
const requestSuccess = ref<string | null>(null)

const {
  submitting: requestSubmitting,
  error: requestError,
  submit: submitRequest,
  clearErrors: clearRequestErrors,
} = useSubmit(
  async () => {
    const res = await authApi.requestPasswordReset({ email: email.value.trim() })
    requestSuccess.value = res.message
    email.value = ''
  },
  { fallbackError: '요청 처리 중 오류가 발생했습니다.' },
)

async function handleRequest() {
  requestSuccess.value = null
  clearRequestErrors()
  const err = validateEmail(email.value)
  if (err) {
    requestError.value = err
    return
  }
  await submitRequest()
}

// 토큰이 있을 때: 새 비밀번호 설정
const confirmForm = reactive({ newPassword: '', newPasswordConfirm: '' })

const {
  submitting: confirmSubmitting,
  error: confirmError,
  submit: submitConfirm,
  clearErrors: clearConfirmErrors,
} = useSubmit(
  async () => {
    const res = await authApi.confirmPasswordReset({
      token: token.value,
      newPassword: confirmForm.newPassword,
    })
    toast.success(res.message)
    router.replace({ name: 'login' })
  },
  { fallbackError: '비밀번호 재설정에 실패했습니다.' },
)

async function handleConfirm() {
  clearConfirmErrors()
  const err =
    validatePassword(confirmForm.newPassword) ??
    (confirmForm.newPassword !== confirmForm.newPasswordConfirm
      ? '새 비밀번호가 일치하지 않습니다.'
      : null)
  if (err) {
    confirmError.value = err
    return
  }
  await submitConfirm()
}
</script>

<template>
  <div class="flex justify-center px-4 pt-14 pb-24 sm:pt-24">
    <BaseCard as="section" aria-labelledby="reset-title" class="flex w-full max-w-[380px] flex-col gap-[18px] sm:p-7">
      <span class="font-mono text-[11px] text-subtle">
        {{ token ? '2단계 · 새 비밀번호' : '1단계 · 링크 요청' }}
      </span>
      <div>
        <h1
          id="reset-title"
          class="text-gradient pb-1 text-[26px] leading-tight font-semibold tracking-[-0.04em]"
        >
          {{ token ? '새 비밀번호 설정' : '비밀번호를 잊으셨나요?' }}
        </h1>
        <p class="mt-1.5 text-sm leading-relaxed text-muted">
          {{
            token
              ? '새로운 비밀번호를 입력하면 기존 모든 기기에서 로그아웃됩니다.'
              : '가입하신 이메일로 비밀번호 재설정 링크를 보내드립니다.'
          }}
        </p>
      </div>

      <template v-if="token">
        <AlertBox v-if="confirmError">{{ confirmError }}</AlertBox>

        <form class="flex flex-col gap-[18px]" @submit.prevent="handleConfirm">
          <BaseInput
            id="reset-new-pw"
            v-model="confirmForm.newPassword"
            label="새 비밀번호"
            type="password"
            autocomplete="new-password"
            placeholder="8~64자 (UTF-8 기준 72바이트 이하)"
          />
          <BaseInput
            id="reset-new-pw-confirm"
            v-model="confirmForm.newPasswordConfirm"
            label="새 비밀번호 확인"
            type="password"
            autocomplete="new-password"
            placeholder="새 비밀번호를 다시 입력하세요"
          />

          <BaseButton type="submit" size="lg" block :loading="confirmSubmitting">
            {{ confirmSubmitting ? '변경 중...' : '비밀번호 재설정 완료' }}
          </BaseButton>
        </form>

        <RouterLink
          to="/password-reset"
          class="self-center rounded text-[13px] text-fg-2 transition-colors outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
        >
          재설정 메일 다시 요청하기
        </RouterLink>
      </template>

      <template v-else>
        <AlertBox v-if="requestSuccess" variant="success">{{ requestSuccess }}</AlertBox>
        <AlertBox v-if="requestError">{{ requestError }}</AlertBox>

        <form class="flex flex-col gap-[18px]" @submit.prevent="handleRequest">
          <BaseInput
            id="reset-email"
            v-model="email"
            label="이메일"
            type="email"
            placeholder="you@example.com"
          />

          <BaseButton type="submit" size="lg" block :loading="requestSubmitting">
            {{ requestSubmitting ? '요청 중...' : '재설정 메일 받기' }}
          </BaseButton>
        </form>

        <RouterLink
          to="/login"
          class="self-center rounded text-[13px] text-fg-2 transition-colors outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
        >
          ← 로그인으로 돌아가기
        </RouterLink>
      </template>
    </BaseCard>
  </div>
</template>
