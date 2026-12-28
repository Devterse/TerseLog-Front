<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authApi } from '@/api/auth'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { PASSWORD_HINT, validateEmail, validatePassword, validatePasswordConfirm } from '@/utils/validation'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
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
    // 서버가 모든 기기의 로그인을 끝냈다. 로그인한 채 비밀번호를 정한 경우(구글·GitHub 가입) 이 화면의 로그인 표시도 지운다
    auth.clearSession()
    toast.success(res.message)
    router.replace({ name: 'login' })
  },
  { fallbackError: '비밀번호 재설정에 실패했습니다.' },
)

async function handleConfirm() {
  clearConfirmErrors()
  const err =
    validatePassword(confirmForm.newPassword) ??
    validatePasswordConfirm(confirmForm.newPassword, confirmForm.newPasswordConfirm, '새 비밀번호')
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
          class="title-auth"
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
            :placeholder="PASSWORD_HINT"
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

        <BaseButton to="/password-reset" variant="link" class="self-center">
          재설정 메일 다시 요청하기
        </BaseButton>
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

        <BaseButton to="/login" variant="link" class="self-center">
          ← 로그인으로 돌아가기
        </BaseButton>
      </template>
    </BaseCard>
  </div>
</template>
