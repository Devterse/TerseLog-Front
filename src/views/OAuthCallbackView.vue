<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { oauthApi } from '@/api/oauth'
import SignupConsent from '@/components/auth/SignupConsent.vue'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import type { OAuthLoginRequest, OAuthProvider } from '@/types/api'
import { ApiError, getErrorMessage } from '@/utils/error'
import { OAUTH_PROVIDER_LABEL, parseOAuthProvider, takeOAuthIntent } from '@/utils/oauth'
import { NICKNAME_HINT, validateAgeConfirmed, validateNickname, validateTermsAgreed } from '@/utils/validation'

// 구글·GitHub에서 돌아오는 화면(/oauth/callback/google?code=...&state=...).
// 로그인을 끝내거나, 처음 온 사람에게 닉네임과 동의를 받거나, 탈퇴를 끝낸다
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()

const intent = takeOAuthIntent()
const withdrawing = intent.purpose === 'withdraw'

// 처음 온 사람이면 채워진다. 새로고침하면 사라지고 처음부터 다시 한다
const pending = ref<{ signupToken: string; email: string } | null>(null)
const failure = ref<string | null>(null)
// 오류 code에 따라 다음에 할 일을 안내한다
const nextStep = ref<{ to: string; label: string } | null>(null)

const NEXT_STEPS: Record<string, { to: string; label: string }> = {
  a022: { to: '/verify-email', label: '인증 메일 다시 받기' },
  a034: { to: '/password-reset', label: '비밀번호 찾기' },
}

const queryText = (name: string) => (typeof route.query[name] === 'string' ? (route.query[name] as string) : '')

onMounted(async () => {
  const provider = parseOAuthProvider(route.params.provider)
  const request: OAuthLoginRequest = { code: queryText('code'), state: queryText('state') }
  const denied = queryText('error') === 'access_denied'
  // 한 번 쓴 코드를 주소와 방문 기록에 남기지 않는다
  await router.replace({ path: route.path })

  if (denied) {
    failure.value = withdrawing ? '확인을 취소해서 탈퇴하지 않았습니다.' : '로그인을 취소했습니다.'
    return
  }
  if (!provider || !request.code || !request.state) {
    failure.value = '로그인 정보가 없습니다. 처음부터 다시 시도해 주세요.'
    return
  }
  try {
    await (withdrawing ? finishWithdraw(provider, request) : finishLogin(provider, request))
  } catch (err) {
    failure.value = getErrorMessage(err, '처리 중 오류가 발생했습니다.')
    if (err instanceof ApiError) nextStep.value = NEXT_STEPS[err.code] ?? null
  }
})

async function finishLogin(provider: OAuthProvider, request: OAuthLoginRequest) {
  const result = await auth.loginWithOAuth(provider, request)
  if (result.signupToken) {
    pending.value = { signupToken: result.signupToken, email: result.email ?? '' }
    return
  }
  enter()
}

async function finishWithdraw(provider: OAuthProvider, request: OAuthLoginRequest) {
  await oauthApi.withdraw(provider, request)
  auth.clearSession()
  toast.info('회원 탈퇴가 완료되었습니다.')
  await router.replace({ name: 'home' })
}

function enter() {
  toast.success(`${auth.user?.nickname}님, 환영합니다.`)
  void router.replace(intent.redirect)
}

const form = reactive({ nickname: '', termsAgreed: false, ageConfirmed: false })

const { submitting, error, fieldErrors, hasFieldErrors, submit, setFieldError, clearErrors } = useSubmit(
  async (signupToken: string) => {
    await auth.signupWithOAuth({ signupToken, nickname: form.nickname.trim() })
    enter()
  },
  { fallbackError: '회원가입 중 오류가 발생했습니다.' },
)

async function handleSignup() {
  if (!pending.value) return
  clearErrors()
  const checks: [field: string, message: string | null][] = [
    ['nickname', validateNickname(form.nickname)],
    ['terms', validateTermsAgreed(form.termsAgreed)],
    ['age', validateAgeConfirmed(form.ageConfirmed)],
  ]
  for (const [field, message] of checks) {
    if (message) setFieldError(field, message)
  }
  if (hasFieldErrors.value) return
  await submit(pending.value.signupToken)
}

const providerLabel = () => {
  const provider = parseOAuthProvider(route.params.provider)
  return provider ? OAUTH_PROVIDER_LABEL[provider] : '소셜'
}
</script>

<template>
  <div class="flex min-h-[calc(100dvh-140px)] items-center justify-center px-4 py-16">
    <!-- 실패·취소 -->
    <div v-if="failure" class="flex w-full max-w-[380px] flex-col gap-6 text-center">
      <h1 class="title-auth">{{ withdrawing ? '탈퇴하지 못했습니다' : '로그인하지 못했습니다' }}</h1>
      <AlertBox class="text-left">{{ failure }}</AlertBox>
      <div class="flex flex-wrap justify-center gap-2">
        <BaseButton v-if="nextStep" :to="nextStep.to">{{ nextStep.label }}</BaseButton>
        <BaseButton :variant="nextStep ? 'secondary' : 'primary'" :to="withdrawing ? '/settings' : '/login'">
          {{ withdrawing ? '설정으로 돌아가기' : '로그인으로 돌아가기' }}
        </BaseButton>
      </div>
    </div>

    <!-- 처음 온 사람: 닉네임과 동의 -->
    <div v-else-if="pending" class="flex w-full max-w-[380px] flex-col gap-7">
      <div class="text-center">
        <h1 class="title-auth">거의 다 됐습니다</h1>
        <p class="mt-2 text-sm leading-relaxed text-muted">
          <span class="font-medium wrap-anywhere text-fg">{{ pending.email }}</span> 주소로 가입합니다.<br />
          사용할 닉네임을 정해 주세요.
        </p>
      </div>
      <form class="flex flex-col gap-3.5" @submit.prevent="handleSignup">
        <AlertBox v-if="error">{{ error }}</AlertBox>
        <BaseInput
          id="oauth-nickname"
          v-model="form.nickname"
          label="닉네임"
          size="md"
          :error="fieldErrors.nickname"
          :hint="NICKNAME_HINT"
        />
        <SignupConsent
          v-model:terms-agreed="form.termsAgreed"
          v-model:age-confirmed="form.ageConfirmed"
          :terms-error="fieldErrors.terms"
          :age-error="fieldErrors.age"
        >
          {{ providerLabel() }}에서 받은 이메일과 회원 번호, 닉네임은 가입과 로그인에만 쓰고 탈퇴하면 바로 지웁니다.
        </SignupConsent>
        <BaseButton type="submit" size="lg" block :loading="submitting" class="mt-1">
          {{ submitting ? '가입 처리 중...' : '가입하고 시작하기' }}
        </BaseButton>
      </form>
      <p class="text-center text-[13px] text-subtle">
        이미 다른 이메일로 가입했나요?
        <RouterLink
          to="/login"
          class="ml-0.5 rounded-sm font-medium text-fg outline-none underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-accent"
        >
          로그인
        </RouterLink>
      </p>
    </div>

    <LoadingState v-else :message="withdrawing ? '탈퇴를 처리하는 중...' : '로그인하는 중...'" />
  </div>
</template>
