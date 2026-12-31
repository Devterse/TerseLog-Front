<script setup lang="ts">
import { computed } from 'vue'
import { BOARD_ICONS } from '@/components/board/boardIcons'
import type { BoardIcon } from '@/types/api'

// 이름이 옆에 글자로 있으므로 보조기기에는 숨긴다
const props = withDefaults(defineProps<{ icon: BoardIcon; size?: number }>(), { size: 21 })

// 옛 화면을 열어 둔 사이 서버에 새 아이콘이 생기면 모르는 이름이 온다. 그때는 폴더
const shown = computed(() => (BOARD_ICONS[props.icon] ?? BOARD_ICONS.FOLDER).component)
</script>

<template>
  <component :is="shown" :size="size" :stroke-width="1.75" class="shrink-0" aria-hidden="true" />
</template>
