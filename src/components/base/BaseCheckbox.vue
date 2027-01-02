<script setup lang="ts">
import { useId } from 'vue'

// 라벨은 slot으로 받는다(링크를 넣을 수 있게)
// size: md 16px · lg 20px(로그인·가입 화면)
withDefaults(defineProps<{ error?: string | null; size?: 'md' | 'lg' }>(), { error: null, size: 'md' })

const model = defineModel<boolean>({ required: true })

const id = useId()
</script>

<template>
  <div>
    <div class="flex items-start gap-2.5">
      <input
        :id="id"
        v-model="model"
        type="checkbox"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error ? `${id}-msg` : undefined"
        class="mt-0.5 shrink-0 rounded accent-accent outline-none focus-visible:ring-3 focus-visible:ring-accent/30"
        :class="size === 'lg' ? 'size-5' : 'size-4'"
      />
      <label :for="id" class="leading-relaxed text-fg-2" :class="size === 'lg' ? 'text-[15px]' : 'text-[13px]'"><slot /></label>
    </div>
    <p v-if="error" :id="`${id}-msg`" class="mt-1 pl-[26px] text-xs text-danger">{{ error }}</p>
  </div>
</template>
