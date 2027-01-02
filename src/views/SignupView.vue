<script setup lang="ts">
import { reactive, ref } from 'vue'
import { authApi } from '@/api/auth'
import { userApi } from '@/api/user'
import AgeConfirm from '@/components/auth/AgeConfirm.vue'
import AuthLayout from '@/components/auth/AuthLayout.vue'
import AuthLink from '@/components/auth/AuthLink.vue'
import NicknameField from '@/components/auth/NicknameField.vue'
import SocialLogin from '@/components/auth/SocialLogin.vue'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useSubmit } from '@/composables/useSubmit'
import {
  PASSWORD_LENGTH_HINT,
  validateAgeConfirmed,
  validateEmail,
  validateNickname,
  validatePassword,
  validatePasswordConfirm,
} from '@/utils/validation'

const form = reactive({
  email: '',
  nickname: '',
  password: '',
  passwordConfirm: '',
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
  <AuthLayout v-if="completedEmail" title="회원가입이 완료되었습니다" done>
    <template #description>
      <p>
        <span class="font-medium text-fg">{{ completedEmail }}</span> 주소로 이메일 인증 링크를 발송했습니다.<br />
        메일함에서 인증을 완료한 뒤 로그인해 주세요.
      </p>
      <p class="mt-2 text-xs text-subtle">메일이 보이지 않으면 스팸함도 확인해 주세요.</p>
    </template>

    <AlertBox v-if="resendMessage" variant="success" class="mb-3">{{ resendMessage }}</AlertBox>
    <AlertBox v-if="resendError" class="mb-3">{{ resendError }}</AlertBox>
    <div class="flex flex-col gap-2.5">
      <BaseButton to="/login" size="2xl" block>로그인하러 가기</BaseButton>
      <BaseButton variant="secondary" size="2xl" block :loading="resending" @click="handleResend">
        {{ resending ? '보내는 중...' : '인증 메일 다시 받기' }}
      </BaseButton>
    </div>
  </AuthLayout>

  <AuthLayout v-else title="계정 만들기" variant="compact">
    <template #description>TerseLog에서 간결한 기록을 시작해 보세요.</template>

    <form class="flex flex-col gap-2.5" @submit.prevent="handleSubmit">
      <AlertBox v-if="error">{{ error }}</AlertBox>

      <BaseInput
        id="signup-email"
        v-model="form.email"
        label="이메일"
        hide-label
        size="2xl"
        type="email"
        :error="fieldErrors.email"
        autocomplete="email"
        placeholder="이메일"
      />
      <NicknameField id="signup-nickname" v-model="form.nickname" :error="fieldErrors.nickname" />
      <BaseInput
        id="signup-password"
        v-model="form.password"
        label="비밀번호"
        hide-label
        size="2xl"
        type="password"
        revealable
        :error="fieldErrors.password"
        autocomplete="new-password"
        :placeholder="`비밀번호 (${PASSWORD_LENGTH_HINT})`"
      />
      <BaseInput
        id="signup-password-confirm"
        v-model="form.passwordConfirm"
        label="비밀번호 확인"
        hide-label
        size="2xl"
        type="password"
        revealable
        :error="fieldErrors.passwordConfirm"
        autocomplete="new-password"
        placeholder="비밀번호 확인"
      />

      <AgeConfirm v-model="form.ageConfirmed" :error="fieldErrors.age">
        이메일, 닉네임, 비밀번호는 가입과 로그인에만 쓰고 탈퇴하면 바로 지웁니다.
      </AgeConfirm>

      <BaseButton type="submit" size="2xl" block :loading="submitting" class="mt-1">
        {{ submitting ? '가입 처리 중...' : '회원가입' }}
      </BaseButton>
    </form>

    <SocialLogin redirect="/" />

    <template #footer>
      이미 계정이 있나요?
      <AuthLink to="/login" strong class="-ml-2">로그인</AuthLink>
    </template>
  </AuthLayout>
</template>
