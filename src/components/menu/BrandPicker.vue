<script setup lang="ts">
import { computed } from 'vue'
import { Check, Palette } from '@lucide/vue'
import { useThemeStore } from '@/stores/theme'
import { BRANDS } from '@/utils/brand'

// 내 메뉴의 "화면 모양" 아래에서 브랜드 컬러를 고른다. 누르면 바로 바뀐다
defineProps<{ large?: boolean }>()
const theme = useThemeStore()
const label = computed(() => BRANDS.find((b) => b.id === theme.brand)?.label)
</script>

<template>
  <div role="group" aria-label="브랜드 컬러" :class="large ? 'px-5 pt-4 pb-3' : 'px-3 pt-2 pb-1.5'">
    <div class="flex items-center font-medium text-fg" :class="large ? 'gap-4 text-base font-normal' : 'gap-3 text-[15px]'">
      <Palette :size="large ? 22 : 19" :stroke-width="1.75" class="shrink-0" :class="!large && 'text-fg-2'" aria-hidden="true" />
      <span class="flex-1">브랜드 컬러</span>
      <span class="font-normal text-muted" :class="large ? 'text-sm' : 'text-[13px]'">{{ label }}</span>
    </div>
    <div class="grid grid-cols-6" :class="large ? 'mt-2 -mx-1' : 'mt-1 -mx-1'">
      <button
        v-for="brand in BRANDS"
        :key="brand.id"
        type="button"
        :data-brand="brand.id"
        :aria-label="brand.label"
        :aria-pressed="brand.id === theme.brand"
        class="grid cursor-pointer place-items-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
        :class="large ? 'h-12' : 'h-10'"
        @click="theme.setBrand(brand.id)"
      >
        <span
          class="grid place-items-center rounded-full bg-accent text-on-accent ring-offset-2 ring-offset-elevated"
          :class="[large ? 'size-8' : 'size-6', brand.id === theme.brand && 'ring-2 ring-accent']"
        >
          <Check v-if="brand.id === theme.brand" :size="large ? 18 : 14" :stroke-width="3" aria-hidden="true" />
        </span>
      </button>
    </div>
  </div>
</template>
