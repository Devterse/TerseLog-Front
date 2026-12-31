<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { authApi } from '@/api/auth'
import AuthCard from '@/components/auth/AuthCard.vue'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import { useRequest } from '@/composables/useRequest'
import { useSubmit } from '@/composables/useSubmit'
import { validateEmail } from '@/utils/validation'

const route = useRoute()

// URL의 token 확인: loading → 확인 중, data → 성공, error → 실패
const {
  data: verified,
  loading: verifying,
  error: verifyError,
  execute: verifyToken,
} = useRequest((token: string) => authApi.confirmEmailVerification({ token }), {
  fallbackError: '이메일 인증에 실패했습니다. 다시 요청해 주세요.',
})

onMounted(() => {
  const token = typeof route.query.token === 'string' ? route.query.token.trim() : ''
  if (token) verifyToken(token)
})

const resendEmail = ref('')
const resendMessage = ref<string | null>(null)

const { submitting, error: resendError, submit, clearErrors } = useSubmit(
  async () => {
    const res = await authApi.resendEmailVerification({ email: resendEmail.value.trim() })
    resendMessage.value = res.message
    resendEmail.value = ''
  },
  { fallbackError: '인증 메일 재발송 중 오류가 발생했습니다.' },
)

async function handleResend() {
  resendMessage.value = null
  clearErrors()
  const err = validateEmail(resendEmail.value)
  if (err) {
    resendError.value = err
    return
  }
  await submit()
}
</script>

<template>
  <AuthCard v-if="verifying" title="이메일 인증 확인 중">
    <LoadingState message="잠시만 기다려 주세요." />
  </AuthCard>

  <AuthCard v-else-if="verified" title="이메일 인증 완료" done>
    <template #description>{{ verified.message }}</template>
    <BaseButton to="/login" size="lg" block>로그인하기</BaseButton>
  </AuthCard>

  <!-- 토큰 없음 또는 실패: 인증 메일 재발송 -->
  <AuthCard v-else title="인증 메일 다시 받기">
    <template #description>가입하신 이메일 주소를 입력하면 인증 링크를 다시 보내드립니다.</template>

    <AlertBox v-if="verifyError">{{ verifyError }}</AlertBox>
    <AlertBox v-if="resendMessage" variant="success">{{ resendMessage }}</AlertBox>
    <AlertBox v-if="resendError">{{ resendError }}</AlertBox>

    <form class="flex gap-2" @submit.prevent="handleResend">
      <BaseInput
        id="verify-email"
        v-model="resendEmail"
        label="이메일"
        hide-label
        type="email"
        size="md"
        placeholder="you@example.com"
        class="min-w-0 flex-1"
      />
      <BaseButton type="submit" variant="secondary" size="field" :loading="submitting">
        {{ submitting ? '발송 중...' : '보내기' }}
      </BaseButton>
    </form>

    <BaseButton to="/login" variant="link" class="self-center">
      ← 로그인으로 돌아가기
    </BaseButton>
  </AuthCard>
</template>
