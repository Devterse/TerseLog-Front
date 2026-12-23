<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { Check } from 'lucide-vue-next'
import { authApi } from '@/api/auth'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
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
  <div class="flex justify-center px-4 pt-14 pb-24 sm:pt-24">
    <!-- 확인 중 -->
    <section
      v-if="verifying"
      aria-labelledby="verify-title"
      class="flex w-full max-w-[380px] flex-col items-center text-center"
    >
      <h1 id="verify-title" class="text-gradient pb-1 text-[26px] leading-tight font-semibold tracking-[-0.04em]">
        이메일 인증 확인 중
      </h1>
      <LoadingState message="잠시만 기다려 주세요." />
    </section>

    <!-- 성공 -->
    <section
      v-else-if="verified"
      aria-labelledby="verify-title"
      class="flex w-full max-w-[380px] flex-col items-center gap-[18px] text-center"
    >
      <span
        class="inline-flex size-14 items-center justify-center rounded-full border border-success/35 bg-success/10 text-success shadow-[0_0_40px_color-mix(in_oklab,var(--color-success)_25%,transparent)]"
        aria-hidden="true"
      >
        <Check :size="24" :stroke-width="2.2" />
      </span>
      <div>
        <h1 id="verify-title" class="text-gradient pb-1 text-[26px] leading-tight font-semibold tracking-[-0.04em]">
          이메일 인증 완료
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-muted">{{ verified.message }}</p>
      </div>
      <BaseButton to="/login" size="lg">로그인하기</BaseButton>
    </section>

    <!-- 토큰 없음 또는 실패: 인증 메일 재발송 -->
    <BaseCard
      v-else
      as="section"
      aria-labelledby="verify-title"
      class="flex w-full max-w-[380px] flex-col gap-4 sm:p-7"
    >
      <span
        v-if="verifyError"
        class="inline-flex items-center gap-1.5 font-mono text-[11px] text-danger"
      >
        <span class="size-1.5 rounded-full bg-danger" aria-hidden="true" />
        인증 링크 확인 실패
      </span>
      <div>
        <h1
          id="verify-title"
          class="text-gradient pb-1 text-[26px] leading-tight font-semibold tracking-[-0.04em]"
        >
          인증 메일 다시 받기
        </h1>
        <p class="mt-1.5 text-sm leading-relaxed text-muted">
          가입하신 이메일 주소를 입력하면 인증 링크를 다시 보내드립니다.
        </p>
      </div>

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

      <RouterLink
        to="/login"
        class="self-center rounded text-[13px] text-fg-2 transition-colors outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
      >
        ← 로그인으로 돌아가기
      </RouterLink>
    </BaseCard>
  </div>
</template>
