<script setup lang="ts">
import BaseInput from '@/components/base/BaseInput.vue'
import { NICKNAME_HINT } from '@/utils/validation'

// 가입할 때 정하는 닉네임 칸(이메일 가입, 구글·GitHub 가입)
defineProps<{ id: string; error?: string | null }>()

const model = defineModel<string>({ required: true })
</script>

<template>
  <BaseInput :id="id" v-model="model" label="닉네임" hide-label size="2xl" :error="error" :placeholder="`닉네임 (${NICKNAME_HINT})`" />
</template>
