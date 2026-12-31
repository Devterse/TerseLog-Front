<script setup lang="ts">
import { computed } from 'vue'
import { splitByKeyword } from '@/utils/keyword'

const props = defineProps<{ text: string; keyword: string }>()
const parts = computed(() => splitByKeyword(props.text, props.keyword))
</script>

<template>
  <template v-for="(part, i) in parts" :key="i"
    ><mark v-if="part.match" class="bg-transparent font-bold text-accent">{{ part.text }}</mark
    ><template v-else>{{ part.text }}</template></template
  >
</template>
