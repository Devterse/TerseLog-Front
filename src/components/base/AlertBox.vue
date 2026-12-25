<script setup lang="ts">
import { computed } from 'vue'
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-vue-next'

// 상태색/8 배경 + 상태색/25 테두리 + 아이콘. icon=false면 아이콘 없이 그린다
const props = withDefaults(
  defineProps<{ variant?: 'error' | 'success' | 'warning' | 'info'; size?: 'md' | 'sm'; icon?: boolean }>(),
  { variant: 'error', size: 'md', icon: true },
)

const VARIANT = {
  error: 'border-danger/25 bg-danger/8 text-danger',
  success: 'border-success/25 bg-success/8 text-success',
  warning: 'border-warning/25 bg-warning/8 text-warning',
  info: 'border-accent/20 bg-accent/8 text-fg-2',
} as const
const SIZE = { md: 'gap-2.5 rounded-[10px] px-3.5 py-3 text-[13px]', sm: 'gap-2 rounded-lg px-3 py-2.5 text-xs' } as const
const ICON = { error: AlertCircle, success: CheckCircle2, warning: AlertTriangle, info: Info } as const

const iconComponent = computed(() => ICON[props.variant])
</script>

<template>
  <div
    :role="variant === 'error' || variant === 'warning' ? 'alert' : undefined"
    class="flex items-start border leading-relaxed"
    :class="[VARIANT[variant], SIZE[size]]"
  >
    <component
      :is="iconComponent"
      v-if="icon"
      :size="size === 'sm' ? 14 : 16"
      class="shrink-0"
      :class="[size === 'sm' ? 'mt-px' : 'mt-0.5', variant === 'info' && 'text-accent']"
      aria-hidden="true"
    />
    <div class="min-w-0 flex-1 whitespace-pre-line wrap-anywhere"><slot /></div>
  </div>
</template>
