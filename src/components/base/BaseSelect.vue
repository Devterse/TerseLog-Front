<script setup lang="ts" generic="T extends string | number">
import { computed, useAttrs, useId } from 'vue'
import { ChevronDown } from 'lucide-vue-next'

// BaseInput과 같은 모양의 select. <option>은 기본 슬롯에 넣는다.
// - size: md 40px · sm 32px
// - variant='bare': 테두리·배경 없는 투명형(검색 상자 안 검색 대상 선택 등)
// class는 루트 div에, 나머지 attrs(disabled, name 등)는 select에 붙인다
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    label?: string
    hideLabel?: boolean
    error?: string | null
    size?: 'sm' | 'md'
    variant?: 'default' | 'bare'
    id?: string
  }>(),
  { label: undefined, hideLabel: false, error: null, size: 'md', variant: 'default', id: undefined },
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

const selectClass = computed(() => {
  if (props.variant === 'bare') {
    return 'h-6 w-full appearance-none bg-transparent pr-5 text-[13px] text-fg-2 outline-none cursor-pointer rounded-sm focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-60'
  }
  return [
    'w-full appearance-none border bg-surface text-fg outline-none cursor-pointer transition-[border-color,box-shadow]',
    'disabled:cursor-not-allowed disabled:opacity-60',
    props.size === 'sm' ? 'h-8 pl-2.5 pr-8 rounded-[7px] text-[13px]' : 'h-10 pl-3 pr-9 rounded-lg text-sm',
    props.error
      ? 'border-danger focus:ring-3 focus:ring-danger/15'
      : 'border-line-strong focus:border-accent/55 focus:ring-3 focus:ring-accent/15',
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
        :class="variant === 'bare' ? 'right-0' : size === 'sm' ? 'right-2.5' : 'right-3'"
        aria-hidden="true"
      />
    </div>
    <p v-if="error" :id="messageId" class="mt-1.5 text-xs text-danger">{{ error }}</p>
  </div>
</template>
