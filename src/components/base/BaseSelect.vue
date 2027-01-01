<script setup lang="ts" generic="T extends string | number">
import { computed, useAttrs, useId } from 'vue'
import { ChevronDown } from '@lucide/vue'

// BaseInput과 같은 모양의 select. <option>은 기본 슬롯에 넣는다.
// - size: xl 48px(테두리 없이 채운 큰 칸) · md 40px · sm 36px(버튼과 한 줄에 놓는 좁은 칸. 긴 이름은 줄인다)
// - hideError: 오류 문구를 화면에서 숨긴다(스크린리더에는 읽힘). 칸이 좁아 문구를 다른 곳에 보여줄 때
// - variant='bare': 테두리·배경 없는 투명형(검색 상자 안 검색 대상 선택 등)
// class는 루트 div에, 나머지 attrs(disabled, name 등)는 select에 붙인다
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    label?: string
    hideLabel?: boolean
    error?: string | null
    hideError?: boolean
    size?: 'sm' | 'md' | 'xl'
    variant?: 'default' | 'bare'
    id?: string
  }>(),
  { label: undefined, hideLabel: false, error: null, hideError: false, size: 'md', variant: 'default', id: undefined },
)

const model = defineModel<T>({ required: true })

const attrs = useAttrs()
const selectAttrs = computed(() => {
  const { class: _class, ...rest } = attrs
  return rest
})

const autoId = useId()
const selectId = computed(() => props.id ?? autoId)
const messageId = computed(() => `${selectId.value}-msg`)

const SIZE = {
  sm: 'h-9 pl-2.5 pr-6 rounded-lg bg-surface text-[13px] text-ellipsis',
  md: 'h-10 pl-3 pr-9 rounded-lg bg-surface text-sm',
  xl: 'h-12 pl-4 pr-10 rounded-[14px] bg-surface-2 text-base',
} as const

const selectClass = computed(() => {
  if (props.variant === 'bare') {
    return 'h-6 w-full appearance-none bg-transparent pr-5 text-[13px] text-fg-2 outline-none cursor-pointer rounded-sm focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-60'
  }
  return [
    'w-full appearance-none border text-fg outline-none cursor-pointer transition-[border-color,box-shadow]',
    'disabled:cursor-not-allowed disabled:opacity-60',
    SIZE[props.size],
    props.error ? 'border-danger focus:ring-danger/15' : 'focus:border-accent/55 focus:ring-accent/15',
    !props.error && (props.size === 'xl' ? 'border-transparent' : 'border-line-strong'),
    'focus:ring-3',
  ]
})
</script>

<template>
  <div :class="attrs.class">
    <label
      v-if="label"
      :for="selectId"
      :class="hideLabel || variant === 'bare' ? 'sr-only' : 'block mb-1.5 text-[13px] text-fg-2'"
    >
      {{ label }}
    </label>
    <div class="relative">
      <select
        :id="selectId"
        v-model="model"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error ? messageId : undefined"
        v-bind="selectAttrs"
        :class="selectClass"
      >
        <slot />
      </select>
      <ChevronDown
        :size="variant === 'bare' || size === 'sm' ? 13 : 15"
        class="pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted"
        :class="variant === 'bare' ? 'right-0' : size === 'sm' ? 'right-2' : 'right-3'"
        aria-hidden="true"
      />
    </div>
    <p v-if="error" :id="messageId" :class="hideError ? 'sr-only' : 'mt-1.5 text-xs text-danger'">{{ error }}</p>
  </div>
</template>
