<script setup lang="ts">
import { ref, watch } from 'vue'
import { userApi } from '@/api/user'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { validateNickname } from '@/utils/validation'

const auth = useAuthStore()
const toast = useToastStore()

const nickname = ref('')

watch(
  () => auth.user,
  (user) => {
    if (user) nickname.value = user.nickname
  },
  { immediate: true },
)

const { submitting, error, submit, clearErrors } = useSubmit(
  async (userId: number) => {
    await userApi.updateNickname(userId, { nickname: nickname.value.trim() })
    await auth.fetchMe()
    toast.success('닉네임이 변경되었습니다.')
  },
  { fallbackError: '닉네임 변경에 실패했습니다.' },
)

async function handleSave() {
  if (!auth.user) return
  clearErrors()
  const err = validateNickname(nickname.value)
  if (err) {
    error.value = err
    return
  }
  await submit(auth.user.id)
}
</script>

<template>
  <BaseCard as="section" aria-labelledby="settings-nickname-title">
    <h2 id="settings-nickname-title" class="text-[15px] font-semibold tracking-tight text-fg">닉네임</h2>
    <p class="mt-1 mb-4 text-[13px] text-muted">게시글과 댓글에 표시되는 공개 이름입니다.</p>

    <AlertBox v-if="error" size="sm" class="mb-4">{{ error }}</AlertBox>

    <form class="flex gap-2" @submit.prevent="handleSave">
      <BaseInput
        id="set-nickname"
        v-model="nickname"
        label="닉네임"
        hide-label
        size="md"
        placeholder="한글·영문·숫자 2~20자"
        class="min-w-0 flex-1"
      />
      <BaseButton type="submit" size="field" :loading="submitting">
        {{ submitting ? '저장 중...' : '저장' }}
      </BaseButton>
    </form>
  </BaseCard>
</template>
