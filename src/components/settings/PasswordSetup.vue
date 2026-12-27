<script setup lang="ts">
import { ref } from 'vue'
import { authApi } from '@/api/auth'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useAuthStore } from '@/stores/auth'

// 구글·GitHub로만 가입해 비밀번호가 없는 회원에게 PasswordForm 대신 보여준다.
// 물어볼 현재 비밀번호가 없으므로, 비밀번호 재설정 메일로 본인임을 확인하고 처음 비밀번호를 정한다
const auth = useAuthStore()

const sentTo = ref<string | null>(null)

const { submitting, error, submit, clearErrors } = useSubmit(
  async (email: string) => {
    await authApi.requestPasswordReset({ email })
    sentTo.value = email
  },
  { fallbackError: '메일을 요청하지 못했습니다.' },
)

async function handleSend() {
  if (!auth.user) return
  sentTo.value = null
  clearErrors()
  await submit(auth.user.email)
}
</script>

<template>
  <BaseCard
    id="settings-password"
    as="section"
    tabindex="-1"
    aria-labelledby="settings-password-title"
    class="scroll-mt-28 outline-none"
  >
    <h2 id="settings-password-title" class="text-[15px] font-semibold tracking-tight text-fg">
      비밀번호 설정
    </h2>
    <p class="mt-1 mb-[18px] text-[13px] leading-relaxed text-muted">
      아직 비밀번호가 없습니다. 설정하면 이메일로도 로그인할 수 있고, 지금 쓰는 로그인 방법도 그대로 쓸 수 있습니다.
      메일로 받은 링크에서 비밀번호를 정하면 모든 기기에서 로그아웃됩니다.
    </p>

    <AlertBox v-if="error" size="sm" class="mb-4">{{ error }}</AlertBox>
    <AlertBox v-if="sentTo" variant="success" size="sm" class="mb-4">
      {{ sentTo }} 주소로 메일을 요청했습니다. 메일의 링크에서 비밀번호를 정해 주세요.
    </AlertBox>

    <div class="flex justify-end">
      <BaseButton variant="secondary" :loading="submitting" @click="handleSend">
        {{ submitting ? '요청 중...' : '비밀번호 설정 메일 받기' }}
      </BaseButton>
    </div>
  </BaseCard>
</template>
