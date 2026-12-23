<script setup lang="ts">
import { ref, watch } from 'vue'
import { authApi } from '@/api/auth'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useToastStore } from '@/stores/toast'
import type { UserResponse } from '@/types/api'

// target이 있으면 열린다. 관리자 본인의 현재 비밀번호로 확인한 뒤 대상 회원을 탈퇴 처리한다
const props = defineProps<{ target: UserResponse | null }>()
const emit = defineEmits<{ close: []; withdrawn: [] }>()

const toast = useToastStore()
const adminPassword = ref('')

const { submitting, error, submit, clearErrors } = useSubmit(
  async (target: UserResponse) => {
    await authApi.withdraw(target.id, { currentPassword: adminPassword.value })
    toast.success(`${target.nickname} 계정이 탈퇴 처리되었습니다.`)
    emit('withdrawn')
  },
  { fallbackError: '탈퇴 처리에 실패했습니다.' },
)

watch(
  () => props.target,
  () => {
    adminPassword.value = ''
    clearErrors()
  },
)

async function handleConfirm() {
  if (!props.target) return
  clearErrors()
  if (!adminPassword.value) {
    error.value = '관리자 본인의 현재 비밀번호를 입력해주세요.'
    return
  }
  await submit(props.target)
}
</script>

<template>
  <BaseModal
    :open="target != null"
    title="회원 탈퇴 처리"
    :closable="!submitting"
    @close="emit('close')"
  >
    <template #description>
      <strong class="font-medium text-fg">
        {{ target?.nickname }}({{ target?.username }})
      </strong>
      계정을 탈퇴 처리합니다. 확인용으로 <strong class="font-medium text-fg-2">관리자 본인의 현재 비밀번호</strong>를 입력하세요.
    </template>

    <AlertBox v-if="error" size="sm" class="mb-4">{{ error }}</AlertBox>

    <div class="mb-5">
      <BaseInput
        id="admin-withdraw-pw"
        v-model="adminPassword"
        label="관리자 현재 비밀번호"
        type="password"
        size="md"
        autocomplete="current-password"
      />
    </div>

    <template #footer>
      <BaseButton variant="ghost" size="sm" :disabled="submitting" @click="emit('close')">
        취소
      </BaseButton>
      <BaseButton
        variant="danger"
        size="sm"
        :disabled="!adminPassword"
        :loading="submitting"
        @click="handleConfirm"
      >
        {{ submitting ? '처리 중...' : '탈퇴 처리' }}
      </BaseButton>
    </template>
  </BaseModal>
</template>
