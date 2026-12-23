<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { ApiError } from '@/utils/error'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()

const form = reactive({
  username: '',
  password: '',
})

// 오류 code(a022: 이메일 미인증)로 분기해야 해서 useSubmit 대신 직접 처리한다
const submitting = ref(false)
const errorMessage = ref<string | null>(null)
const emailNotVerified = ref(false)

const LINK_CLASS =
  'rounded-sm text-fg-2 outline-none transition-colors hover:text-fg focus-visible:ring-2 focus-visible:ring-accent'

// 같은 사이트 안의 경로만 허용한다('//host'처럼 다른 오리진으로 가는 값은 차단)
function safeRedirect(value: unknown): string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/'
}

async function handleSubmit() {
  errorMessage.value = null
  emailNotVerified.value = false

  if (!form.username.trim() || !form.password) {
    errorMessage.value = '아이디와 비밀번호를 입력해주세요.'
    return
  }

  submitting.value = true
  try {
    const user = await auth.login({
      username: form.username.trim(),
      password: form.password,
    })
    toast.success(`${user.nickname}님, 환영합니다.`)
    router.replace(safeRedirect(route.query.redirect))
  } catch (err) {
    if (err instanceof ApiError) {
      errorMessage.value = err.message
      emailNotVerified.value = err.code === 'a022'
    } else {
      errorMessage.value = '로그인 중 오류가 발생했습니다.'
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="flex min-h-[calc(100dvh-140px)] items-center justify-center px-4 py-16">
    <div class="flex w-full max-w-[360px] flex-col gap-7">
      <div class="flex flex-col items-center gap-[18px] text-center">
        <span
          class="inline-flex size-12 items-center justify-center rounded-[14px] border border-line-strong bg-surface-2 text-fg shadow-[0_0_40px_color-mix(in_oklab,var(--color-accent)_25%,transparent)]"
          aria-hidden="true"
        >
          <svg width="22" height="22" viewBox="0 0 20 20">
            <path d="M5 6h10M10 6v9" class="stroke-fg" stroke-width="2" stroke-linecap="round" />
          </svg>
        </span>
        <div>
          <h1 class="text-gradient pb-1 text-[26px] font-semibold leading-tight tracking-[-0.04em]">TerseLog에 로그인</h1>
          <p class="mt-2 text-sm text-muted">계속하려면 계정 정보를 입력하세요.</p>
        </div>
      </div>

      <form class="flex flex-col gap-3" @submit.prevent="handleSubmit">
        <BaseInput
          id="login-username"
          v-model="form.username"
          label="아이디"
          hide-label
          autocomplete="username"
          placeholder="아이디"
        />
        <BaseInput
          id="login-password"
          v-model="form.password"
          label="비밀번호"
          hide-label
          type="password"
          autocomplete="current-password"
          placeholder="비밀번호"
        />

        <AlertBox v-if="errorMessage" :variant="emailNotVerified ? 'warning' : 'error'">
          {{ errorMessage }}
          <RouterLink
            v-if="emailNotVerified"
            to="/verify-email"
            class="ml-1 rounded-sm underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            인증 메일 다시 받기
          </RouterLink>
        </AlertBox>

        <BaseButton type="submit" size="lg" block :loading="submitting" class="mt-1">
          {{ submitting ? '로그인 중...' : '로그인' }}
        </BaseButton>
      </form>

      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[13px]">
        <span class="flex items-center gap-2 text-subtle">
          <RouterLink to="/password-reset" :class="LINK_CLASS">비밀번호 찾기</RouterLink>
          <span aria-hidden="true">·</span>
          <RouterLink to="/verify-email" :class="LINK_CLASS">인증 메일 재발송</RouterLink>
        </span>
        <span class="text-subtle">
          계정이 없나요?
          <RouterLink to="/signup" class="ml-0.5 rounded-sm font-medium text-fg outline-none hover:underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent">회원가입</RouterLink>
        </span>
      </div>
    </div>
  </div>
</template>
