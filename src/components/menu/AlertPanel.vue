<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import AlertList from '@/components/menu/AlertList.vue'
import { usePopover } from '@/composables/usePopover'
import { useAlertStore } from '@/stores/alert'
import { useToastStore } from '@/stores/toast'
import { getErrorMessage } from '@/utils/error'

// 넓은 화면은 오른쪽 위 종 아래에 뜨는 창, 좁은 화면은 아래에서 올라오는 창이다
const PANEL_ID = 'alert-panel'
const WIDE = '(min-width: 1024px)'

const route = useRoute()
const alerts = useAlertStore()
const toast = useToastStore()
const isWide = ref(false)
const panelRef = ref<HTMLElement | null>(null)

async function readAll() {
  try {
    await alerts.readAll()
  } catch (err) {
    toast.error(getErrorMessage(err, '알림을 읽음으로 바꾸지 못했습니다.'))
  }
}

const { onShow, onHide } = usePopover(PANEL_ID, panelRef, alerts.close)

watch(
  () => alerts.isOpen,
  async (open) => {
    onHide()
    if (!open) return
    isWide.value = window.matchMedia(WIDE).matches
    if (isWide.value) await onShow() // 좁은 화면은 BaseModal이 포커스와 닫기를 맡는다
  },
)
watch(() => route.fullPath, () => alerts.close())
</script>

<template>
  <section
    v-if="alerts.isOpen && isWide"
    :id="PANEL_ID"
    ref="panelRef"
    tabindex="-1"
    aria-labelledby="alert-title"
    class="fixed top-14 right-5 z-40 w-[380px] rounded-[28px] border border-line-strong bg-elevated px-3 pt-5 pb-3 shadow-overlay outline-none"
  >
    <div class="mb-3 flex items-center justify-between px-3.5">
      <h2 id="alert-title" class="text-lg font-bold text-fg">알림</h2>
      <BaseButton v-if="alerts.unreadCount > 0" variant="link" @click="readAll">모두 읽음</BaseButton>
    </div>
    <AlertList />
  </section>
  <BaseModal :open="alerts.isOpen && !isWide" size="lg" title="알림" @close="alerts.close()">
    <div v-if="alerts.unreadCount > 0" class="-mt-2 mb-3 flex justify-end">
      <BaseButton variant="link" @click="readAll">모두 읽음</BaseButton>
    </div>
    <AlertList class="-mx-2" />
  </BaseModal>
</template>
