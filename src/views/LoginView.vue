<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AuthLayout from '@/components/auth/AuthLayout.vue'
import AuthLink from '@/components/auth/AuthLink.vue'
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
  <AuthLayout title="TerseLog" variant="login">
    <template #description>간결하게 쓰고, 오래 읽히는 기록</template>

    <form class="flex flex-col gap-3" @submit.prevent="handleSubmit">
      <BaseInput
        id="login-email"
        v-model="form.email"
        label="이메일"
        type="email"
        size="2xl"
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
        size="2xl"
        revealable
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

      <BaseButton type="submit" size="2xl" block :loading="submitting" class="mt-1.5">
        {{ submitting ? '로그인 중...' : '로그인' }}
      </BaseButton>
    </form>

    <SocialLogin :redirect="safeRedirect(route.query.redirect)" />

    <template #footer>
      <AuthLink to="/password-reset">비밀번호 찾기</AuthLink>
      <span class="h-3.5 w-px bg-line-strong" aria-hidden="true" />
      <AuthLink to="/signup" strong>회원가입</AuthLink>
    </template>
  </AuthLayout>
</template>
