<script setup lang="ts" generic="T extends string | number">
// 정렬 토글·탭 전환용 세그먼트.
// - mode='toggle'(기본): role=group + aria-pressed (정렬 등)
// - mode='tabs': role=tablist + role=tab + aria-selected (탭 화면 전환. 패널 연결은 tabIdPrefix/panelId로)
// - variant='pill': 둥근 버튼 묶음(목록 위 정렬), 'boxed': 테두리 박스 안의 탭(관리자 탭)
const props = withDefaults(
  defineProps<{
    // class: 옵션별 추가 class(예: 'hidden md:inline-flex'로 모바일에서 숨김)
    options: readonly { value: T; label: string; class?: string }[]
    label: string
    mode?: 'toggle' | 'tabs'
    variant?: 'pill' | 'boxed'
    size?: 'sm' | 'md' // boxed에서만 쓴다
    // mode='tabs'에서 각 탭 id = `${tabIdPrefix}-${value}`, aria-controls = panelId
    tabIdPrefix?: string
    panelId?: string
  }>(),
  { mode: 'toggle', variant: 'pill', size: 'sm', tabIdPrefix: undefined, panelId: undefined },
)

const model = defineModel<T>({ required: true })

const BUTTON = {
  pill: {
    on: 'h-[38px] rounded-full bg-fg px-4 text-sm font-semibold text-canvas',
    off: 'h-[38px] rounded-full bg-surface px-4 text-sm font-semibold text-fg-2 hover:text-fg',
  },
  boxed: {
    on: 'rounded-[7px] bg-surface-2 text-[13px] text-fg',
    off: 'rounded-[7px] text-[13px] text-muted hover:text-fg',
  },
} as const

function select(value: T) {
  if (value !== model.value) model.value = value
}

// tabs 모드: 좌우 화살표로 이동(roving tabindex). class로 숨겨진 옵션은 건너뛴다
function onKeydown(e: KeyboardEvent, index: number) {
  if (props.mode !== 'tabs') return
  const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (delta === 0) return
  e.preventDefault()
  const group = (e.currentTarget as HTMLElement).parentElement
  const buttons = group ? Array.from(group.querySelectorAll<HTMLElement>('button')) : []
  const count = props.options.length
  for (let step = 1; step < count; step++) {
    const nextIndex = (index + delta * step + count * step) % count
    const button = buttons[nextIndex]
    if (button && button.offsetParent === null) continue
    select(props.options[nextIndex].value)
    button?.focus()
    return
  }
}
</script>

<template>
  <div
    :role="mode === 'tabs' ? 'tablist' : 'group'"
    :aria-label="label"
    class="inline-flex max-w-full items-center overflow-x-auto no-scrollbar"
    :class="variant === 'boxed' ? 'gap-0.5 rounded-[10px] border border-line bg-surface p-[3px]' : 'gap-2'"
  >
    <button
      v-for="(option, index) in options"
      :id="mode === 'tabs' && tabIdPrefix ? `${tabIdPrefix}-${option.value}` : undefined"
      :key="String(option.value)"
      type="button"
      :role="mode === 'tabs' ? 'tab' : undefined"
      :aria-pressed="mode === 'toggle' ? option.value === model : undefined"
      :aria-selected="mode === 'tabs' ? option.value === model : undefined"
      :aria-controls="mode === 'tabs' ? panelId : undefined"
      :tabindex="mode === 'tabs' && option.value !== model ? -1 : undefined"
      class="shrink-0 whitespace-nowrap transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent"
      :class="[
        BUTTON[variant][option.value === model ? 'on' : 'off'],
        variant === 'boxed' && (size === 'md' ? 'h-8 px-3.5' : 'h-[30px] px-3'),
        option.class,
      ]"
      @click="select(option.value)"
      @keydown="onKeydown($event, index)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
