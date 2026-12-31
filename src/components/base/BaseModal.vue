<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'

// size=lg: 큰 제목과 넓은 여백. 휴대폰에서는 아래에서 올라온다(메뉴, 게시판 등록·수정)
// closable=false면 Esc·배경 클릭으로 닫지 않는다(제출 중 잠금용)
const props = withDefaults(
  defineProps<{ open: boolean; title?: string; description?: string; size?: 'md' | 'lg'; closable?: boolean }>(),
  { title: undefined, description: undefined, size: 'md', closable: true },
)
const emit = defineEmits<{ close: [] }>()

const titleId = useId()
const panelRef = ref<HTMLElement | null>(null)
let previousFocus: HTMLElement | null = null

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function focusableElements(): HTMLElement[] {
  return panelRef.value ? Array.from(panelRef.value.querySelectorAll<HTMLElement>(FOCUSABLE)) : []
}

function requestClose() {
  if (props.closable) emit('close')
}

// Tab은 패널 안에서만 돈다(마지막 → 처음, 처음 → 마지막)
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    requestClose()
    return
  }
  if (e.key !== 'Tab') return
  const items = focusableElements()
  if (items.length === 0) {
    e.preventDefault()
    panelRef.value?.focus()
    return
  }
  const first = items[0]
  const last = items[items.length - 1]
  const active = document.activeElement
  if (e.shiftKey && (active === first || active === panelRef.value)) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && active === last) {
    e.preventDefault()
    first.focus()
  }
}

// 열 때 첫 포커스 가능 요소(없으면 패널)로 옮기고, 닫을 때 열기 전 요소로 돌려준다
async function onOpen() {
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  document.addEventListener('keydown', onKeydown)
  await nextTick()
  ;(focusableElements()[0] ?? panelRef.value)?.focus()
}

function onClose() {
  document.removeEventListener('keydown', onKeydown)
  previousFocus?.focus()
  previousFocus = null
}

watch(
  () => props.open,
  (open, wasOpen) => {
    if (open) onOpen()
    else if (wasOpen) onClose()
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  if (props.open) onClose()
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex justify-center bg-scrim backdrop-blur-sm"
      :class="size === 'lg' ? 'items-end sm:items-center sm:p-5' : 'items-center p-5'"
      @click.self="requestClose"
    >
      <div
        ref="panelRef"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="title ? titleId : undefined"
        tabindex="-1"
        class="w-full border border-line-strong bg-elevated text-fg shadow-overlay outline-none"
        :class="
          size === 'lg'
            ? 'thin-scroll max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-[28px] px-5 pt-3 pb-6 sm:max-w-[520px] sm:rounded-[28px] sm:p-7'
            : 'max-w-[400px] rounded-2xl p-[22px]'
        "
      >
        <div v-if="size === 'lg'" class="mx-auto mb-4 h-[5px] w-11 rounded-full bg-line-strong sm:hidden" aria-hidden="true" />
        <h2
          v-if="title"
          :id="titleId"
          class="text-fg"
          :class="[
            size === 'lg' ? 'text-[22px] font-bold tracking-[-0.02em]' : 'text-base font-semibold tracking-tight',
            description || $slots.description ? 'mb-1.5' : 'mb-4',
          ]"
        >
          {{ title }}
        </h2>
        <p v-if="description || $slots.description" class="mb-4 text-[13px] leading-relaxed text-muted">
          <slot name="description">{{ description }}</slot>
        </p>
        <slot />
        <div v-if="$slots.footer" class="flex justify-end gap-2">
          <slot name="footer" />
        </div>
      </div>
    </div>
  </Teleport>
</template>
