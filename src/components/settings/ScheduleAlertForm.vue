<script setup lang="ts">
import { onMounted } from 'vue'
import { notificationApi } from '@/api/notification'
import BaseSwitch from '@/components/base/BaseSwitch.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'
import { useRequest } from '@/composables/useRequest'
import { useSubmit } from '@/composables/useSubmit'
import type { NotificationSetting } from '@/types/api'

const { data: setting, loading, error: loadError, execute } = useRequest(
  async () => (await notificationApi.getSetting()).data,
  { fallbackError: '알림 설정을 불러오지 못했습니다.' },
)
onMounted(() => void execute())

const { submitting, error, submit, clearErrors } = useSubmit(
  async (next: NotificationSetting) => {
    await notificationApi.updateSetting(next)
    setting.value = next
  },
  { fallbackError: '알림 설정을 바꾸지 못했습니다.' },
)

function change(part: Partial<NotificationSetting>) {
  clearErrors()
  if (setting.value) void submit({ ...setting.value, ...part })
}
</script>

<template>
  <SettingsSection id="settings-alert" title="일정 알림" :error="error ?? loadError">
    <template #description>일정이 시작하기 전에 어디로 알려 줄지 정합니다.</template>

    <LoadingState v-if="loading && !setting" />
    <div v-else-if="setting" class="flex flex-col gap-5">
      <BaseSwitch
        label="사이트 안 알림"
        description="오른쪽 위 종 모양에 표시돼요."
        :model-value="setting.site"
        :disabled="submitting"
        @update:model-value="change({ site: $event })"
      />
      <BaseSwitch
        label="이메일 알림"
        description="가입한 이메일로 보내요. 하루에 보낼 수 있는 양을 넘으면 사이트에 알려 드려요."
        :model-value="setting.email"
        :disabled="submitting"
        @update:model-value="change({ email: $event })"
      />
    </div>
  </SettingsSection>
</template>
