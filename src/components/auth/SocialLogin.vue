<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { oauthApi } from '@/api/oauth'
import AlertBox from '@/components/base/AlertBox.vue'
import IconButton from '@/components/base/IconButton.vue'
import ProviderIcon from '@/components/auth/ProviderIcon.vue'
import { useRequest } from '@/composables/useRequest'
import type { OAuthProvider } from '@/types/api'
import { getErrorMessage } from '@/utils/error'
import { goToProvider, OAUTH_PROVIDER_LABEL } from '@/utils/oauth'

// 로그인·회원가입 화면의 구글·GitHub 버튼. 서버에 키가 없거나 목록을 못 받으면 아무것도 그리지 않는다(이메일 로그인은 그대로 된다)
const props = defineProps<{ redirect: string }>()

const { data: providers, execute: load } = useRequest(async () => (await oauthApi.getProviders()).data)
onMounted(load)

const starting = ref<OAuthProvider | null>(null)
const error = ref<string | null>(null)

async function handleClick(provider: OAuthProvider) {
  if (starting.value) return
  starting.value = provider
  error.value = null
  try {
    const { data } = await oauthApi.startLogin(provider)
    goToProvider(data.authorizationUrl, { purpose: 'login', redirect: props.redirect })
  } catch (err) {
    error.value = getErrorMessage(err, '로그인 화면을 열지 못했습니다.')
  }
  // 뒤로 가기로 이 화면이 그대로 되살아나도 다시 누를 수 있게 한다
  starting.value = null
}
</script>

<template>
  <div v-if="providers?.length" class="mt-6 flex flex-col gap-4">
    <AlertBox v-if="error">{{ error }}</AlertBox>
    <div class="flex justify-center gap-7">
      <IconButton
        v-for="provider in providers"
        :key="provider"
        :label="`${OAUTH_PROVIDER_LABEL[provider]}로 계속하기`"
        :tone="provider === 'GITHUB' ? 'solid' : 'outline'"
        size="2xl"
        :disabled="starting !== null"
        :aria-busy="starting === provider || undefined"
        @click="handleClick(provider)"
      >
        <ProviderIcon :provider="provider" />
      </IconButton>
    </div>
  </div>
</template>
