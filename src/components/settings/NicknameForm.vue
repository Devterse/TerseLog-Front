<script setup lang="ts">
import { userApi } from '@/api/user'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useUserForm } from '@/composables/useUserForm'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { NICKNAME_HINT, validateNickname } from '@/utils/validation'

const auth = useAuthStore()
const toast = useToastStore()

const { fields: form, markSaved } = useUserForm(['nickname'])

const { submitting, error, submit, clearErrors } = useSubmit(
  async (userId: number) => {
    const submitted = { ...form }
    await userApi.updateNickname(userId, { nickname: submitted.nickname.trim() })
    markSaved(submitted)
    await auth.fetchMe()
    toast.success('닉네임이 변경되었습니다.')
  },
  { fallbackError: '닉네임 변경에 실패했습니다.' },
)

async function handleSave() {
  if (!auth.user) return
  clearErrors()
  error.value = validateNickname(form.nickname)
  if (error.value) return
  await submit(auth.user.id)
}
</script>

<template>
  <SettingsSection id="settings-nickname" title="닉네임" :error="error">
    <template #description>게시글과 댓글에 표시되는 공개 이름입니다.</template>

    <form class="flex gap-2" @submit.prevent="handleSave">
      <BaseInput
        id="set-nickname"
        v-model="form.nickname"
        label="닉네임"
        hide-label
        size="md"
        :placeholder="NICKNAME_HINT"
        class="min-w-0 flex-1"
      />
      <BaseButton type="submit" size="field" :loading="submitting">
        {{ submitting ? '저장 중...' : '저장' }}
      </BaseButton>
    </form>
  </SettingsSection>
</template>
