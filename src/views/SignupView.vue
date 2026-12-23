<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Check } from 'lucide-vue-next'
import { userApi } from '@/api/user'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useSubmit } from '@/composables/useSubmit'
import {
  validateEmail,
  validateNickname,
  validatePassword,
  validateUsername,
} from '@/utils/validation'

const form = reactive({
  username: '',
  email: '',
  nickname: '',
  password: '',
  passwordConfirm: '',
})

const completedEmail = ref<string | null>(null)

const { submitting, error, fieldErrors, hasFieldErrors, submit, setFieldError, clearErrors } =
  useSubmit(
    async () => {
      await userApi.join({
        username: form.username.trim(),
        email: form.email.trim(),
        nickname: form.nickname.trim(),
        password: form.password,
      })
      completedEmail.value = form.email.trim()
    },
    { fallbackError: '회원가입 중 오류가 발생했습니다.' },
  )

async function handleSubmit() {
  clearErrors()

  const checks: [field: string, message: string | null][] = [
    ['username', validateUsername(form.username)],
    ['email', validateEmail(form.email)],
    ['nickname', validateNickname(form.nickname)],
    ['password', validatePassword(form.password)],
    ['passwordConfirm', form.password !== form.passwordConfirm ? '비밀번호가 일치하지 않습니다.' : null],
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
        <h1 class="text-gradient pb-1 text-[26px] font-semibold leading-tight tracking-[-0.04em]">회원가입이 완료되었습니다</h1>
        <p class="mt-3 text-sm leading-relaxed text-muted">
          <span class="font-medium text-fg">{{ completedEmail }}</span> 주소로 이메일 인증 링크를 발송했습니다.<br />
          메일함에서 인증을 완료한 뒤 로그인해 주세요.
        </p>
      </div>
      <div class="flex flex-wrap justify-center gap-2">
        <BaseButton to="/login">로그인하러 가기</BaseButton>
        <BaseButton to="/verify-email" variant="secondary">인증 메일 재발송</BaseButton>
      </div>
    </div>

    <div v-else class="flex w-full max-w-[380px] flex-col gap-7">
      <div class="text-center">
        <h1 class="text-gradient pb-1 text-[26px] font-semibold leading-tight tracking-[-0.04em]">계정 만들기</h1>
        <p class="mt-2 text-sm text-muted">TerseLog에서 간결한 기록을 시작해 보세요.</p>
      </div>

      <form class="flex flex-col gap-3.5" @submit.prevent="handleSubmit">
        <AlertBox v-if="error">{{ error }}</AlertBox>

        <BaseInput
          id="signup-username"
          v-model="form.username"
          label="아이디"
          size="md"
          :error="fieldErrors.username"
          hint="영문 소문자·숫자·밑줄(_) 4~20자"
          autocomplete="username"
        />
        <BaseInput
          id="signup-email"
          v-model="form.email"
          label="이메일"
          type="email"
          size="md"
          :error="fieldErrors.email"
          autocomplete="email"
          placeholder="you@example.com"
        />
        <BaseInput
          id="signup-nickname"
          v-model="form.nickname"
          label="닉네임"
          size="md"
          :error="fieldErrors.nickname"
          hint="한글·영문·숫자 2~20자"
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
        <p class="-mt-1 text-xs text-muted">비밀번호는 8~64자 (UTF-8 기준 72바이트 이하)</p>

        <BaseButton type="submit" size="lg" block :loading="submitting" class="mt-1">
          {{ submitting ? '가입 처리 중...' : '회원가입' }}
        </BaseButton>
      </form>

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
