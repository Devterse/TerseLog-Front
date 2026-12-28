<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Check } from '@lucide/vue'
import { authApi } from '@/api/auth'
import { userApi } from '@/api/user'
import SignupConsent from '@/components/auth/SignupConsent.vue'
import SocialLogin from '@/components/auth/SocialLogin.vue'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useSubmit } from '@/composables/useSubmit'
import {
  NICKNAME_HINT,
  PASSWORD_HINT,
  validateAgeConfirmed,
  validateEmail,
  validateNickname,
  validatePassword,
  validatePasswordConfirm,
  validateTermsAgreed,
} from '@/utils/validation'

const form = reactive({
  email: '',
  nickname: '',
  password: '',
  passwordConfirm: '',
  termsAgreed: false,
  ageConfirmed: false,
})

const completedEmail = ref<string | null>(null)

const { submitting, error, fieldErrors, hasFieldErrors, submit, setFieldError, clearErrors } =
  useSubmit(
    async () => {
      await userApi.join({
        email: form.email.trim(),
        nickname: form.nickname.trim(),
        password: form.password,
      })
      completedEmail.value = form.email.trim()
    },
    { fallbackError: '회원가입 중 오류가 발생했습니다.' },
  )

// 가입 완료 화면에서 방금 가입한 주소로 바로 다시 보낸다
const resendMessage = ref<string | null>(null)

const {
  submitting: resending,
  error: resendError,
  submit: submitResend,
  clearErrors: clearResendErrors,
} = useSubmit(
  async (email: string) => {
    await authApi.resendEmailVerification({ email })
    // 서버 문구는 가입 여부를 숨기는 표현이라, 방금 가입한 사람에게 맞는 문구를 쓴다(이미 인증했으면 메일은 가지 않는다)
    resendMessage.value = '인증 메일을 다시 요청했습니다. 이미 인증했다면 바로 로그인하면 됩니다.'
  },
  { fallbackError: '인증 메일 재발송 중 오류가 발생했습니다.' },
)

async function handleResend() {
  if (!completedEmail.value) return
  resendMessage.value = null
  clearResendErrors()
  await submitResend(completedEmail.value)
}

async function handleSubmit() {
  clearErrors()

  const checks: [field: string, message: string | null][] = [
    ['email', validateEmail(form.email)],
    ['nickname', validateNickname(form.nickname)],
    ['password', validatePassword(form.password)],
    ['passwordConfirm', validatePasswordConfirm(form.password, form.passwordConfirm)],
    ['terms', validateTermsAgreed(form.termsAgreed)],
    ['age', validateAgeConfirmed(form.ageConfirmed)],
  ]
  for (const [field, message] of checks) {
    if (message) setFieldError(field, message)
  }
  if (hasFieldErrors.value) return

  await submit()
}
</script>

<template>
  <div class="flex min-h-[calc(100dvh-140px)] items-center justify-center px-4 py-16">
    <!-- 가입 완료 -->
    <div v-if="completedEmail" class="flex w-full max-w-[400px] flex-col items-center gap-6 text-center">
      <span
        class="inline-flex size-12 items-center justify-center rounded-[14px] border border-success/30 bg-success/10 text-success shadow-[0_0_40px_color-mix(in_oklab,var(--color-success)_25%,transparent)]"
        aria-hidden="true"
      >
        <Check :size="22" />
      </span>
      <div>
        <h1 class="title-auth">회원가입이 완료되었습니다</h1>
        <p class="mt-3 text-sm leading-relaxed text-muted">
          <span class="font-medium text-fg">{{ completedEmail }}</span> 주소로 이메일 인증 링크를 발송했습니다.<br />
          메일함에서 인증을 완료한 뒤 로그인해 주세요.
        </p>
        <p class="mt-2 text-xs text-subtle">메일이 보이지 않으면 스팸함도 확인해 주세요.</p>
      </div>
      <AlertBox v-if="resendMessage" variant="success">{{ resendMessage }}</AlertBox>
      <AlertBox v-if="resendError">{{ resendError }}</AlertBox>
      <div class="flex flex-wrap justify-center gap-2">
        <BaseButton to="/login">로그인하러 가기</BaseButton>
        <BaseButton variant="secondary" :loading="resending" @click="handleResend">
          {{ resending ? '보내는 중...' : '인증 메일 다시 받기' }}
        </BaseButton>
      </div>
    </div>

    <div v-else class="flex w-full max-w-[380px] flex-col gap-7">
      <div class="text-center">
        <h1 class="title-auth">계정 만들기</h1>
        <p class="mt-2 text-sm text-muted">TerseLog에서 간결한 기록을 시작해 보세요.</p>
      </div>

      <form class="flex flex-col gap-3.5" @submit.prevent="handleSubmit">
        <AlertBox v-if="error">{{ error }}</AlertBox>

        <BaseInput
          id="signup-email"
          v-model="form.email"
          label="이메일"
          type="email"
          size="md"
          :error="fieldErrors.email"
          hint="로그인할 때 쓰고, 인증 메일을 보내는 주소입니다"
          autocomplete="email"
          placeholder="you@example.com"
        />
        <BaseInput
          id="signup-nickname"
          v-model="form.nickname"
          label="닉네임"
          size="md"
          :error="fieldErrors.nickname"
          :hint="NICKNAME_HINT"
        />
        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-2.5">
          <BaseInput
            id="signup-password"
            v-model="form.password"
            label="비밀번호"
            type="password"
            size="md"
            :error="fieldErrors.password"
            autocomplete="new-password"
          />
          <BaseInput
            id="signup-password-confirm"
            v-model="form.passwordConfirm"
            label="비밀번호 확인"
            type="password"
            size="md"
            :error="fieldErrors.passwordConfirm"
            autocomplete="new-password"
          />
        </div>
        <p class="-mt-1 text-xs text-muted">비밀번호는 {{ PASSWORD_HINT }}</p>

        <SignupConsent
          v-model:terms-agreed="form.termsAgreed"
          v-model:age-confirmed="form.ageConfirmed"
          :terms-error="fieldErrors.terms"
          :age-error="fieldErrors.age"
        >
          이메일, 닉네임, 비밀번호는 가입과 로그인에만 쓰고 탈퇴하면 바로 지웁니다.
        </SignupConsent>

        <BaseButton type="submit" size="lg" block :loading="submitting" class="mt-1">
          {{ submitting ? '가입 처리 중...' : '회원가입' }}
        </BaseButton>
      </form>

      <SocialLogin redirect="/" />

      <p class="text-center text-[13px] text-subtle">
        이미 계정이 있나요?
        <RouterLink
          to="/login"
          class="ml-0.5 rounded-sm font-medium text-fg outline-none underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-accent"
        >
          로그인
        </RouterLink>
      </p>
    </div>
  </div>
</template>
