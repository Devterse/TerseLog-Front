<script setup lang="ts">
import { BOARD_ICONS } from '@/components/board/boardIcons'
import BoardIcon from '@/components/board/BoardIcon.vue'
import type { BoardIcon as BoardIconName } from '@/types/api'

const model = defineModel<BoardIconName>({ required: true })

const names = Object.keys(BOARD_ICONS) as BoardIconName[]
</script>

<template>
  <!-- 라디오라 방향키로 옮겨 다닐 수 있다 -->
  <fieldset>
    <legend class="mb-1.5 text-[13px] text-fg-2">아이콘</legend>
    <div class="grid grid-cols-6 gap-1 sm:grid-cols-10">
      <label
        v-for="name in names"
        :key="name"
        :title="BOARD_ICONS[name].label"
        class="relative flex h-11 cursor-pointer items-center justify-center rounded-[14px] transition-colors has-focus-visible:ring-2 has-focus-visible:ring-accent has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-elevated"
        :class="model === name ? 'bg-accent text-on-accent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg'"
      >
        <input v-model="model" type="radio" name="board-icon" :value="name" class="sr-only" />
        <span class="sr-only">{{ BOARD_ICONS[name].label }}</span>
        <BoardIcon :icon="name" :size="22" />
      </label>
    </div>
  </fieldset>
</template>
