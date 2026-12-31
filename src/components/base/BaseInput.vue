<script setup lang="ts">
import { computed, useAttrs, useId } from 'vue'

// class는 루트 div에, 나머지 attrs(placeholder, autocomplete, maxlength, disabled 등)는 input에 붙인다
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    label?: string
    type?: string
    error?: string | null
    // md 40px · lg 44px · xl 48px(테두리 없이 채운 큰 칸)
    size?: 'md' | 'lg' | 'xl'
    id?: string
    // 라벨을 시각적으로 숨긴다(스크린리더에는 읽힘). placeholder만 보이는 폼용
    hideLabel?: boolean
    // 입력 아래 도움말(오류가 있으면 오류가 대신 보인다)
    hint?: string
  }>(),
  {
    label: undefined,
    type: 'text',
    error: null,
    size: 'lg',
    id: undefined,
    hideLabel: false,
    hint: undefined,
  },
)

const model = defineModel<string>({ required: true })

const attrs = useAttrs()
const inputAttrs = computed(() => {
  const { class: _class, ...rest } = attrs
  return rest
})

const autoId = useId()
const inputId = computed(() => props.id ?? autoId)
const messageId = computed(() => `${inputId.value}-msg`)

const SIZE = {
  md: 'h-10 px-3 rounded-lg bg-surface text-sm',
  lg: 'h-11 px-3.5 rounded-[10px] bg-surface text-[15px]',
  xl: 'h-12 px-4 rounded-[14px] bg-surface-2 text-base',
} as const

const inputClass = computed(() => [
  'w-full border text-fg placeholder:text-subtle outline-none transition-[border-color,box-shadow]',
  'disabled:cursor-not-allowed disabled:opacity-60',
  SIZE[props.size],
  props.error
    ? 'border-danger focus:ring-3 focus:ring-danger/15'
    : [
        props.size === 'xl' ? 'border-transparent' : 'border-line-strong',
        'focus:border-accent/55 focus:ring-3 focus:ring-accent/15',
      ],
])
</script>

<template>
  <div :class="attrs.class">
    <label
      v-if="label"
      :for="inputId"
      :class="hideLabel ? 'sr-only' : 'block mb-1.5 text-[13px] text-fg-2'"
    >
      {{ label }}
    </label>
    <input
      :id="inputId"
      v-model="model"
      :type="type"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="error || hint ? messageId : undefined"
      v-bind="inputAttrs"
      :class="inputClass"
    />
    <p v-if="error" :id="messageId" class="mt-1.5 text-xs text-danger">{{ error }}</p>
    <p v-else-if="hint" :id="messageId" class="mt-1.5 text-xs text-muted">{{ hint }}</p>
  </div>
</template>
