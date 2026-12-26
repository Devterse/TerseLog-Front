<script setup lang="ts">
import { useId } from 'vue'

// 라벨은 slot으로 받는다(링크를 넣을 수 있게)
defineProps<{ error?: string | null }>()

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
        class="mt-0.5 size-4 shrink-0 rounded accent-accent outline-none focus-visible:ring-3 focus-visible:ring-accent/30"
      />
      <label :for="id" class="text-[13px] leading-relaxed text-fg-2"><slot /></label>
    </div>
    <p v-if="error" :id="`${id}-msg`" class="mt-1 pl-[26px] text-xs text-danger">{{ error }}</p>
  </div>
</template>
