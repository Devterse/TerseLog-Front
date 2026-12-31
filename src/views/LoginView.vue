<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import SocialLogin from '@/components/auth/SocialLogin.vue'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { ApiError, getErrorMessage } from '@/utils/error'
import { safeRedirect } from '@/utils/safeRedirect'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()

const form = reactive({
  email: '',
  password: '',
})

// 오류 code(a022: 이메일 미인증)로 분기해야 해서 useSubmit 대신 직접 처리한다
const submitting = ref(false)
const errorMessage = ref<string | null>(null)
const emailNotVerified = ref(false)

// 서버가 잠깐 멈춰 이 화면으로 온 뒤 세션이 복원되면 다시 로그인하지 않고 들어간다
watch(
  () => auth.isAuthenticated,
  (authenticated) => {
    if (authenticated && !submitting.value) router.replace(safeRedirect(route.query.redirect))
  },
)

const LINK_CLASS =
  'rounded-sm text-fg-2 outline-none transition-colors hover:text-fg focus-visible:ring-2 focus-visible:ring-accent'

async function handleSubmit() {
  errorMessage.value = null
  emailNotVerified.value = false

  if (!form.email.trim() || !form.password) {
    errorMessage.value = '이메일과 비밀번호를 입력해주세요.'
    return
  }

  submitting.value = true
  try {
    const user = await auth.login({
      email: form.email.trim(),
      password: form.password,
    })
    toast.success(`${user.nickname}님, 환영합니다.`)
    router.replace(safeRedirect(route.query.redirect))
  } catch (err) {
    if (err instanceof ApiError) {
      errorMessage.value = getErrorMessage(err, '로그인 중 오류가 발생했습니다.')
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
        <img
          src="/favicon.svg"
          alt=""
          width="48"
          height="48"
          class="rounded-[12px] shadow-[0_0_40px_color-mix(in_oklab,var(--color-accent)_25%,transparent)]"
        />
        <div>
          <h1 class="title-auth">TerseLog에 로그인</h1>
          <p class="mt-2 text-sm text-muted">계속하려면 계정 정보를 입력하세요.</p>
        </div>
      </div>

      <form class="flex flex-col gap-3" @submit.prevent="handleSubmit">
        <BaseInput
          id="login-email"
          v-model="form.email"
          label="이메일"
          type="email"
          hide-label
          autocomplete="username"
          placeholder="이메일"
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

      <SocialLogin :redirect="safeRedirect(route.query.redirect)" />

      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[13px]">
        <RouterLink to="/password-reset" :class="LINK_CLASS">비밀번호 찾기</RouterLink>
        <span class="text-subtle">
          계정이 없나요?
          <RouterLink to="/signup" class="ml-0.5 rounded-sm font-medium text-fg outline-none hover:underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent">회원가입</RouterLink>
        </span>
      </div>
    </div>
  </div>
</template>
